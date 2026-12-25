import { Notification } from '../../models/notification.model.js';
import { AppError } from '../../utils/app-error.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const notificationService = {
  async listNotifications(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const filter = { recipient: userId };

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate('actor', 'username fullName avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ recipient: userId, isRead: false }),
    ]);

    return {
      notifications,
      unreadCount,
      meta: buildPaginationMeta(total, page, limit),
    };
  },

  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { $set: { isRead: true } },
      { new: true }
    ).lean();

    if (!notification) {
      throw new AppError('Notification not found.', 404);
    }
    return notification;
  },

  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { $set: { isRead: true } }
    );
    return { modifiedCount: result.modifiedCount };
  },
};
