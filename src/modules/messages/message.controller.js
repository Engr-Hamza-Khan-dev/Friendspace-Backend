import { messageService } from './message.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { MESSAGE_STATUS } from '../../utils/constants.js';

export const messageController = {
  send: asyncHandler(async (req, res) => {
    const message = await messageService.sendMessage(req.user, req.body);
    return sendSuccess(res, 201, 'Message sent successfully', { message });
  }),

  edit: asyncHandler(async (req, res) => {
    const message = await messageService.editMessage(
      req.params.messageId,
      req.user._id,
      req.body.content
    );
    return sendSuccess(res, 200, 'Message updated successfully', { message });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await messageService.deleteMessage(req.params.messageId, req.user._id);
    return sendSuccess(res, 200, 'Message deleted successfully', result);
  }),

  addReaction: asyncHandler(async (req, res) => {
    const message = await messageService.addReaction(
      req.params.messageId,
      req.user._id,
      req.body.emoji
    );
    return sendSuccess(res, 200, 'Reaction added successfully', { message });
  }),

  removeReaction: asyncHandler(async (req, res) => {
    const message = await messageService.removeReaction(
      req.params.messageId,
      req.params.reactionId,
      req.user._id
    );
    return sendSuccess(res, 200, 'Reaction removed successfully', { message });
  }),

  markRead: asyncHandler(async (req, res) => {
    const result = await messageService.updateDeliveryStatus(
      req.params.messageId,
      req.user._id,
      MESSAGE_STATUS.READ
    );
    return sendSuccess(res, 200, 'Message marked as read', result);
  }),

  markDelivered: asyncHandler(async (req, res) => {
    const result = await messageService.updateDeliveryStatus(
      req.params.messageId,
      req.user._id,
      MESSAGE_STATUS.DELIVERED
    );
    return sendSuccess(res, 200, 'Message marked as delivered', result);
  }),
};
