import { conversationRepository } from './conversation.repository.js';
import { friendRepository } from '../friends/friend.repository.js';
import { ablyService } from '../../services/ably.service.js';
import { AppError } from '../../utils/app-error.js';
import { ABLY_CHANNELS, ABLY_EVENTS } from '../../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const conversationService = {
  async getOrCreateDirect(currentUserId, participantId) {
    if (String(currentUserId) === String(participantId)) {
      throw new AppError('Cannot create a direct conversation with yourself.', 400);
    }

    const targetUser = await conversationRepository.findActiveUserById(participantId);
    if (!targetUser) {
      throw new AppError('Target user not found.', 404);
    }

    const friendship = await friendRepository.findFriendship(currentUserId, participantId);
    if (!friendship) {
      throw new AppError('You must be friends with this user to start a conversation.', 403);
    }

    const existing = await conversationRepository.findDirectByPair(currentUserId, participantId);
    if (existing) {
      return { conversation: existing, created: false };
    }

    const conversation = await conversationRepository.createDirect(currentUserId, participantId);

    // Tell the other participant so their client can refresh its Ably token
    // (capabilities are per-conversation) and show the new chat immediately.
    await ablyService.publish(
      ABLY_CHANNELS.userNotifications(participantId),
      ABLY_EVENTS.CONVERSATION_CREATED,
      { conversationId: conversation._id, createdBy: currentUserId }
    );

    return { conversation, created: true };
  },

  async listConversations(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const { conversations, total } = await conversationRepository.getUserConversations(userId, {
      skip,
      limit,
    });
    return { conversations, meta: buildPaginationMeta(total, page, limit) };
  },

  async getConversationById(conversationId) {
    const conversation = await conversationRepository.findByIdPopulated(conversationId);
    if (!conversation) {
      throw new AppError('Conversation not found.', 404);
    }
    return conversation;
  },
};
