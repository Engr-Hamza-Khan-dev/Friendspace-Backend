import { Message } from '../../models/message.model.js';
import { Conversation } from '../../models/conversation.model.js';

const SENDER_FIELDS = 'username fullName avatar';

export const messageRepository = {
  findById(messageId) {
    return Message.findById(messageId);
  },

  findByIdPopulated(messageId) {
    return Message.findById(messageId)
      .populate('sender', SENDER_FIELDS)
      .populate({
        path: 'replyTo',
        select: 'content sender type deletedAt',
        populate: { path: 'sender', select: SENDER_FIELDS },
      })
      .lean();
  },

  findByClientMessageId(conversationId, senderId, clientMessageId) {
    if (!clientMessageId) return null;
    return Message.findOne({
      conversation: conversationId,
      sender: senderId,
      clientMessageId,
    })
      .populate('sender', SENDER_FIELDS)
      .lean();
  },

  async createMessage(data) {
    const message = await Message.create(data);
    await Conversation.findByIdAndUpdate(data.conversation, {
      $set: {
        lastMessage: message._id,
        lastActivityAt: message.createdAt,
      },
    });
    return this.findByIdPopulated(message._id);
  },

  async getConversationMessages(conversationId, { cursor, limit = 30 }) {
    const filter = { conversation: conversationId };
    if (cursor) {
      filter._id = { $lt: cursor };
    }

    const items = await Message.find(filter)
      .populate('sender', SENDER_FIELDS)
      .populate({
        path: 'replyTo',
        select: 'content sender type deletedAt',
        populate: { path: 'sender', select: SENDER_FIELDS },
      })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = items.length > limit;
    const messages = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore ? String(messages[messages.length - 1]._id) : null;

    return { messages, nextCursor, hasMore };
  },
};
