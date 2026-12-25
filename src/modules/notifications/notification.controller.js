import { notificationService } from './notification.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const notificationController = {
  list: asyncHandler(async (req, res) => {
    const { notifications, unreadCount, meta } = await notificationService.listNotifications(
      req.user._id,
      req.query
    );
    return sendSuccess(
      res,
      200,
      'Notifications retrieved successfully',
      { notifications, unreadCount },
      meta
    );
  }),

  markRead: asyncHandler(async (req, res) => {
    const notification = await notificationService.markAsRead(
      req.params.notificationId,
      req.user._id
    );
    return sendSuccess(res, 200, 'Notification marked as read', { notification });
  }),

  markAllRead: asyncHandler(async (req, res) => {
    const result = await notificationService.markAllAsRead(req.user._id);
    return sendSuccess(res, 200, 'All notifications marked as read', result);
  }),
};
