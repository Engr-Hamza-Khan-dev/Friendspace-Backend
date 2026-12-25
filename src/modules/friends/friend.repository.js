import { FriendRequest } from '../../models/friend-request.model.js';
import { Friendship, buildPairKey } from '../../models/friendship.model.js';
import { User } from '../../models/user.model.js';
import { FRIEND_REQUEST_STATUS } from '../../utils/constants.js';

const USER_SUMMARY_FIELDS = 'username fullName avatar bio status lastSeen';

export const friendRepository = {
  findActiveUserById(userId) {
    return User.findOne({ _id: userId, isActive: true }).select(USER_SUMMARY_FIELDS).lean();
  },

  findFriendship(userA, userB) {
    return Friendship.findOne({ pairKey: buildPairKey(userA, userB) }).lean();
  },

  createFriendship(userA, userB) {
    return Friendship.create({
      users: [userA, userB],
      pairKey: buildPairKey(userA, userB),
    });
  },

  deleteFriendship(userA, userB) {
    return Friendship.findOneAndDelete({ pairKey: buildPairKey(userA, userB) }).lean();
  },

  async getFriends(userId, { skip, limit }) {
    const filter = { users: userId };
    const [friendships, total] = await Promise.all([
      Friendship.find(filter)
        .populate('users', USER_SUMMARY_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Friendship.countDocuments(filter),
    ]);

    const friends = friendships.map((f) => {
      const friend = f.users.find((u) => String(u._id) !== String(userId));
      return {
        friendshipId: f._id,
        since: f.createdAt,
        user: friend || null,
      };
    });

    return { friends, total };
  },

  findPendingRequestBetween(userA, userB) {
    return FriendRequest.findOne({
      status: FRIEND_REQUEST_STATUS.PENDING,
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    }).lean();
  },

  findRequestById(requestId) {
    return FriendRequest.findById(requestId);
  },

  createRequest(senderId, receiverId) {
    return FriendRequest.create({
      sender: senderId,
      receiver: receiverId,
      status: FRIEND_REQUEST_STATUS.PENDING,
    });
  },

  async getReceivedRequests(userId, { skip, limit }) {
    const filter = { receiver: userId, status: FRIEND_REQUEST_STATUS.PENDING };
    const [requests, total] = await Promise.all([
      FriendRequest.find(filter)
        .populate('sender', USER_SUMMARY_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FriendRequest.countDocuments(filter),
    ]);
    return { requests, total };
  },

  async getSentRequests(userId, { skip, limit }) {
    const filter = { sender: userId, status: FRIEND_REQUEST_STATUS.PENDING };
    const [requests, total] = await Promise.all([
      FriendRequest.find(filter)
        .populate('receiver', USER_SUMMARY_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FriendRequest.countDocuments(filter),
    ]);
    return { requests, total };
  },
};
