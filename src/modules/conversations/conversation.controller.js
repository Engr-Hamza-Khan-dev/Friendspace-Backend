import { conversationService } from './conversation.service.js';
import { messageService } from '../messages/message.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const conversationController = {
  list: asyncHandler(async (req, res) => {
    const { conversations, meta } = await conversationService.listConversations(
      req.user._id,
      req.query
    );
    return sendSuccess(res, 200, 'Conversations retrieved successfully', { conversations }, meta);
  }),

  createDirect: asyncHandler(async (req, res) => {
    const { conversation, created } = await conversationService.getOrCreateDirect(
      req.user._id,
      req.body.participantId
    );
    return sendSuccess(
      res,
      created ? 201 : 200,
      created ? 'Direct conversation created' : 'Direct conversation retrieved',
      { conversation }
    );
  }),

  getById: asyncHandler(async (req, res) => {
    const conversation = await conversationService.getConversationById(req.params.conversationId);
    return sendSuccess(res, 200, 'Conversation retrieved successfully', { conversation });
  }),

  getMessages: asyncHandler(async (req, res) => {
    const { messages, meta } = await messageService.getConversationMessages(
      req.params.conversationId,
      req.query
    );
    return sendSuccess(res, 200, 'Messages retrieved successfully', { messages }, meta);
  }),
};
