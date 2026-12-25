import { friendService } from './friend.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const friendController = {
  getFriends: asyncHandler(async (req, res) => {
    const { friends, meta } = await friendService.getFriends(req.user._id, req.query);
    return sendSuccess(res, 200, 'Friends retrieved successfully', { friends }, meta);
  }),

  sendRequest: asyncHandler(async (req, res) => {
    const request = await friendService.sendRequest(req.user, req.body.receiverId);
    return sendSuccess(res, 201, 'Friend request sent successfully', { request });
  }),

  getReceivedRequests: asyncHandler(async (req, res) => {
    const { requests, meta } = await friendService.getReceivedRequests(req.user._id, req.query);
    return sendSuccess(res, 200, 'Received friend requests retrieved', { requests }, meta);
  }),

  getSentRequests: asyncHandler(async (req, res) => {
    const { requests, meta } = await friendService.getSentRequests(req.user._id, req.query);
    return sendSuccess(res, 200, 'Sent friend requests retrieved', { requests }, meta);
  }),

  acceptRequest: asyncHandler(async (req, res) => {
    const request = await friendService.acceptRequest(req.params.requestId, req.user);
    return sendSuccess(res, 200, 'Friend request accepted', { request });
  }),

  rejectRequest: asyncHandler(async (req, res) => {
    const request = await friendService.rejectRequest(req.params.requestId, req.user._id);
    return sendSuccess(res, 200, 'Friend request rejected', { request });
  }),

  cancelRequest: asyncHandler(async (req, res) => {
    const request = await friendService.cancelRequest(req.params.requestId, req.user._id);
    return sendSuccess(res, 200, 'Friend request cancelled', { request });
  }),

  removeFriend: asyncHandler(async (req, res) => {
    const result = await friendService.removeFriend(req.user._id, req.params.friendId);
    return sendSuccess(res, 200, 'Friend removed successfully', result);
  }),
};
