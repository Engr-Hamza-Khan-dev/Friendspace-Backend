import { userService } from './user.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const userController = {
  getMe: asyncHandler(async (req, res) => {
    const user = await userService.getMyProfile(req.user._id);
    return sendSuccess(res, 200, 'Profile retrieved successfully', { user });
  }),

  updateMe: asyncHandler(async (req, res) => {
    const user = await userService.updateMyProfile(req.user._id, req.body);
    return sendSuccess(res, 200, 'Profile updated successfully', { user });
  }),

  search: asyncHandler(async (req, res) => {
    const { users, meta } = await userService.searchUsers(req.query, req.user._id);
    return sendSuccess(res, 200, 'Users retrieved successfully', { users }, meta);
  }),

  getById: asyncHandler(async (req, res) => {
    const user = await userService.getUserById(req.params.userId);
    return sendSuccess(res, 200, 'User retrieved successfully', { user });
  }),
};
