import { messageRepository } from './message.repository.js';
import { Conversation } from '../../models/conversation.model.js';
import { GroupMember } from '../../models/group-member.model.js';
import { friendRepository } from '../friends/friend.repository.js';
import { ablyService } from '../../services/ably.service.js';
import { AppError } from '../../utils/app-error.js';
import {
  ABLY_CHANNELS,
  ABLY_EVENTS,
  CONVERSATION_TYPE,
  MESSAGE_STATUS,
} from '../../utils/constants.js';

async function assertConversationMember(conversationId, userId) {
  const conversation = await Conversation.findById(conversationId).lean();
  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  if (conversation.type === CONVERSATION_TYPE.GROUP && conversation.group) {
    const membership = await GroupMember.findOne({
      group: conversation.group,
      user: userId,
      isActive: true,
    }).lean();
    if (!membership) {
      throw new AppError('You are not a member of this group conversation.', 403);
    }
  } else {
    const isParticipant = conversation.participants.some((p) => String(p) === String(userId));
    if (!isParticipant) {
      throw new AppError('You are not a participant in this conversation.', 403);
    }
  }

  return conversation;
}

export const messageService = {
  async sendMessage(currentUser, payload) {
    const conversation = await assertConversationMember(payload.conversationId, currentUser._id);

    if (conversation.type !== CONVERSATION_TYPE.GROUP) {
      const otherUserId = conversation.participants.find(
        (p) => String(p) !== String(currentUser._id)
      );
      if (otherUserId) {
        const friendship = await friendRepository.findFriendship(currentUser._id, otherUserId);
        if (!friendship) {
          throw new AppError('You can only send messages to friends.', 403);
        }
      }
    }

    if (payload.clientMessageId) {
      const existing = await messageRepository.findByClientMessageId(
        payload.conversationId,
        currentUser._id,
        payload.clientMessageId
      );
      if (existing) {
        return existing;
      }
    }

    const message = await messageRepository.createMessage({
      conversation: payload.conversationId,
      sender: currentUser._id,
      content: payload.content,
      type: payload.type,
      attachments: payload.attachments,
      replyTo: payload.replyTo || null,
      clientMessageId: payload.clientMessageId || null,
      status: MESSAGE_STATUS.SENT,
    });

    await ablyService.publish(
      ABLY_CHANNELS.conversation(payload.conversationId),
      ABLY_EVENTS.MESSAGE_CREATED,
      {
        messageId: message._id,
        conversationId: payload.conversationId,
        sender: message.sender,
        content: message.content,
        type: message.type,
        attachments: message.attachments,
        replyTo: message.replyTo,
        createdAt: message.createdAt,
      }
    );

    return message;
  },

  async getConversationMessages(conversationId, query) {
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 30));
    const { messages, nextCursor, hasMore } = await messageRepository.getConversationMessages(
      conversationId,
      { cursor: query.cursor, limit }
    );
    return {
      messages,
      meta: { nextCursor, hasMore, limit },
    };
  },

  async editMessage(messageId, currentUserId, content) {
    const message = await messageRepository.findById(messageId);
    if (!message || message.deletedAt) {
      throw new AppError('Message not found.', 404);
    }
    if (String(message.sender) !== String(currentUserId)) {
      throw new AppError('You can only edit your own messages.', 403);
    }

    message.content = content;
    message.editedAt = new Date();
    await message.save();

    const populated = await messageRepository.findByIdPopulated(message._id);
    await ablyService.publish(
      ABLY_CHANNELS.conversation(message.conversation),
      ABLY_EVENTS.MESSAGE_UPDATED,
      {
        messageId: message._id,
        conversationId: message.conversation,
        content: message.content,
        editedAt: message.editedAt,
      }
    );

    return populated;
  },

  async deleteMessage(messageId, currentUserId, scope = 'everyone') {
    const message = await messageRepository.findById(messageId);
    if (!message || message.deletedAt) {
      throw new AppError('Message not found.', 404);
    }

    if (scope === 'me') {
      await assertConversationMember(message.conversation, currentUserId);
      const deletedFor = Array.isArray(message.deletedFor) ? message.deletedFor : [];
      if (!deletedFor.some((id) => String(id) === String(currentUserId))) {
        message.deletedFor = [...deletedFor, currentUserId];
        await message.save();
      }
      return { deleted: true, scope: 'me', messageId: message._id };
    }

    if (String(message.sender) !== String(currentUserId)) {
      throw new AppError('You can only delete your own messages for everyone.', 403);
    }

    message.deletedAt = new Date();
    message.content = '';
    message.attachments = [];
    await message.save();

    await ablyService.publish(
      ABLY_CHANNELS.conversation(message.conversation),
      ABLY_EVENTS.MESSAGE_DELETED,
      {
        messageId: message._id,
        conversationId: message.conversation,
        deletedAt: message.deletedAt,
      }
    );

    return { messageId: message._id, deletedAt: message.deletedAt };
  },

  async addReaction(messageId, currentUserId, emoji) {
    const message = await messageRepository.findById(messageId);
    if (!message || message.deletedAt) {
      throw new AppError('Message not found.', 404);
    }

    await assertConversationMember(message.conversation, currentUserId);

    const alreadyReacted = message.reactions.some(
      (r) => String(r.user) === String(currentUserId) && r.emoji === emoji
    );
    if (!alreadyReacted) {
      message.reactions.push({ emoji, user: currentUserId });
      await message.save();
    }

    await ablyService.publish(
      ABLY_CHANNELS.conversation(message.conversation),
      ABLY_EVENTS.MESSAGE_REACTION_ADDED,
      {
        messageId: message._id,
        conversationId: message.conversation,
        emoji,
        userId: currentUserId,
      }
    );

    return messageRepository.findByIdPopulated(message._id);
  },

  async removeReaction(messageId, reactionId, currentUserId) {
    const message = await messageRepository.findById(messageId);
    if (!message || message.deletedAt) {
      throw new AppError('Message not found.', 404);
    }

    await assertConversationMember(message.conversation, currentUserId);

    const reaction = message.reactions.id(reactionId);
    if (!reaction) {
      throw new AppError('Reaction not found.', 404);
    }
    if (String(reaction.user) !== String(currentUserId)) {
      throw new AppError('You can only remove your own reaction.', 403);
    }

    reaction.deleteOne();
    await message.save();

    await ablyService.publish(
      ABLY_CHANNELS.conversation(message.conversation),
      ABLY_EVENTS.MESSAGE_REACTION_REMOVED,
      {
        messageId: message._id,
        conversationId: message.conversation,
        reactionId,
        userId: currentUserId,
      }
    );

    return messageRepository.findByIdPopulated(message._id);
  },

  async updateDeliveryStatus(messageId, currentUserId, status) {
    const message = await messageRepository.findById(messageId);
    if (!message || message.deletedAt) {
      throw new AppError('Message not found.', 404);
    }

    await assertConversationMember(message.conversation, currentUserId);

    if (String(message.sender) === String(currentUserId)) {
      throw new AppError('Sender cannot acknowledge delivery/read for their own message.', 400);
    }

    // Only upgrade status: sent -> delivered -> read
    if (
      status === MESSAGE_STATUS.DELIVERED &&
      message.status === MESSAGE_STATUS.SENT
    ) {
      message.status = MESSAGE_STATUS.DELIVERED;
      await message.save();
    } else if (status === MESSAGE_STATUS.READ && message.status !== MESSAGE_STATUS.READ) {
      message.status = MESSAGE_STATUS.READ;
      await message.save();
    }

    const eventName =
      status === MESSAGE_STATUS.READ ? ABLY_EVENTS.MESSAGE_READ : ABLY_EVENTS.MESSAGE_DELIVERED;

    await ablyService.publish(ABLY_CHANNELS.conversation(message.conversation), eventName, {
      messageId: message._id,
      conversationId: message.conversation,
      status: message.status,
      acknowledgedBy: currentUserId,
    });

    return { messageId: message._id, status: message.status };
  },
};
