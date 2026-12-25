import { friendRepository } from './friend.repository.js';
import { Notification } from '../../models/notification.model.js';
import { ablyService } from '../../services/ably.service.js';
import { emailService } from '../../services/email.service.js';
import { AppError } from '../../utils/app-error.js';
import {
  ABLY_CHANNELS,
  ABLY_EVENTS,
  FRIEND_REQUEST_STATUS,
  NOTIFICATION_TYPE,
} from '../../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const friendService = {
  async getFriends(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const { friends, total } = await friendRepository.getFriends(userId, { skip, limit });
    return { friends, meta: buildPaginationMeta(total, page, limit) };
  },

  async sendRequest(sender, receiverId) {
    if (String(sender._id) === String(receiverId)) {
      throw new AppError('You cannot send a friend request to yourself.', 400);
    }

    const receiver = await friendRepository.findActiveUserById(receiverId);
    if (!receiver) {
      throw new AppError('Target user not found.', 404);
    }

    const existingFriendship = await friendRepository.findFriendship(sender._id, receiverId);
    if (existingFriendship) {
      throw new AppError('You are already friends with this user.', 409);
    }

    const existingPending = await friendRepository.findPendingRequestBetween(sender._id, receiverId);
    if (existingPending) {
      throw new AppError('A pending friend request already exists between you and this user.', 409);
    }

    const request = await friendRepository.createRequest(sender._id, receiverId);

    await Notification.create({
      recipient: receiverId,
      actor: sender._id,
      type: NOTIFICATION_TYPE.FRIEND_REQUEST,
      title: 'New Friend Request',
      message: `${sender.fullName || sender.username} sent you a friend request.`,
      referenceId: request._id,
    });

    await ablyService.publish(
      ABLY_CHANNELS.userNotifications(receiverId),
      ABLY_EVENTS.FRIEND_REQUEST_RECEIVED,
      {
        requestId: request._id,
        sender: {
          _id: sender._id,
          username: sender.username,
          fullName: sender.fullName,
          avatar: sender.avatar,
        },
        createdAt: request.createdAt,
      }
    );

    emailService
      .sendFriendInvitation({
        toEmail: receiver.email,
        toName: receiver.fullName || receiver.username,
        fromName: sender.fullName || sender.username,
      })
      .catch(() => {});

    return request;
  },

  async getReceivedRequests(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const { requests, total } = await friendRepository.getReceivedRequests(userId, { skip, limit });
    return { requests, meta: buildPaginationMeta(total, page, limit) };
  },

  async getSentRequests(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const { requests, total } = await friendRepository.getSentRequests(userId, { skip, limit });
    return { requests, meta: buildPaginationMeta(total, page, limit) };
  },

  async acceptRequest(requestId, currentUser) {
    const request = await friendRepository.findRequestById(requestId);
    if (!request) {
      throw new AppError('Friend request not found.', 404);
    }

    if (String(request.receiver) !== String(currentUser._id)) {
      throw new AppError('Only the request receiver can accept this friend request.', 403);
    }

    if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
      throw new AppError(`Friend request has already been ${request.status}.`, 400);
    }

    request.status = FRIEND_REQUEST_STATUS.ACCEPTED;
    await request.save();

    const existingFriendship = await friendRepository.findFriendship(request.sender, request.receiver);
    if (!existingFriendship) {
      await friendRepository.createFriendship(request.sender, request.receiver);
    }

    await Notification.create({
      recipient: request.sender,
      actor: currentUser._id,
      type: NOTIFICATION_TYPE.FRIEND_ACCEPTED,
      title: 'Friend Request Accepted',
      message: `${currentUser.fullName || currentUser.username} accepted your friend request.`,
      referenceId: request._id,
    });

    await ablyService.publish(
      ABLY_CHANNELS.userNotifications(request.sender),
      ABLY_EVENTS.FRIEND_REQUEST_ACCEPTED,
      {
        requestId: request._id,
        acceptedBy: {
          _id: currentUser._id,
          username: currentUser.username,
          fullName: currentUser.fullName,
          avatar: currentUser.avatar,
        },
      }
    );

    emailService
      .sendFriendInvitation({
        toEmail: receiver.email,
        toName: receiver.fullName || receiver.username,
        fromName: sender.fullName || sender.username,
      })
      .catch(() => {});

    return request;
  },

  async rejectRequest(requestId, currentUserId) {
    const request = await friendRepository.findRequestById(requestId);
    if (!request) {
      throw new AppError('Friend request not found.', 404);
    }

    if (String(request.receiver) !== String(currentUserId)) {
      throw new AppError('Only the request receiver can reject this friend request.', 403);
    }

    if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
      throw new AppError(`Friend request has already been ${request.status}.`, 400);
    }

    request.status = FRIEND_REQUEST_STATUS.REJECTED;
    await request.save();
    emailService
      .sendFriendInvitation({
        toEmail: receiver.email,
        toName: receiver.fullName || receiver.username,
        fromName: sender.fullName || sender.username,
      })
      .catch(() => {});

    return request;
  },

  async cancelRequest(requestId, currentUserId) {
    const request = await friendRepository.findRequestById(requestId);
    if (!request) {
      throw new AppError('Friend request not found.', 404);
    }

    if (String(request.sender) !== String(currentUserId)) {
      throw new AppError('Only the sender can cancel this friend request.', 403);
    }

    if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
      throw new AppError(`Friend request has already been ${request.status}.`, 400);
    }

    request.status = FRIEND_REQUEST_STATUS.CANCELLED;
    await request.save();
    emailService
      .sendFriendInvitation({
        toEmail: receiver.email,
        toName: receiver.fullName || receiver.username,
        fromName: sender.fullName || sender.username,
      })
      .catch(() => {});

    return request;
  },

  async removeFriend(currentUserId, friendId) {
    const deleted = await friendRepository.deleteFriendship(currentUserId, friendId);
    if (!deleted) {
      throw new AppError('Friendship not found.', 404);
    }
    return { removedFriendId: friendId };
  },
};
