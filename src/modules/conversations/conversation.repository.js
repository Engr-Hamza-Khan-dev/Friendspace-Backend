import { Conversation } from '../../models/conversation.model.js';
import { GroupMember } from '../../models/group-member.model.js';
import { Message } from '../../models/message.model.js';
import { User } from '../../models/user.model.js';
import { buildPairKey } from '../../models/friendship.model.js';
import { CONVERSATION_TYPE } from '../../utils/constants.js';

const USER_FIELDS = 'username fullName avatar status lastSeen';

export const conversationRepository = {
  findActiveUserById(userId) {
    return User.findOne({ _id: userId, isActive: true }).select(USER_FIELDS).lean();
  },

  findDirectByPair(userA, userB) {
    const directPairKey = buildPairKey(userA, userB);
    return Conversation.findOne({ type: CONVERSATION_TYPE.DIRECT, directPairKey })
      .populate('participants', USER_FIELDS)
      .populate('lastMessage')
      .lean();
  },

  async createDirect(userA, userB) {
    const directPairKey = buildPairKey(userA, userB);
    const created = await Conversation.create({
      type: CONVERSATION_TYPE.DIRECT,
      participants: [userA, userB],
      directPairKey,
      lastActivityAt: new Date(),
    });
    return Conversation.findById(created._id)
      .populate('participants', USER_FIELDS)
      .lean();
  },

  async getUserConversations(userId, { skip, limit }) {
    const memberships = await GroupMember.find({ user: userId, isActive: true })
      .select('group')
      .lean();
    const groupIds = memberships.map((m) => m.group);

    const filter = {
      $or: [
        { type: CONVERSATION_TYPE.DIRECT, participants: userId },
        { type: CONVERSATION_TYPE.GROUP, group: { $in: groupIds } },
      ],
    };

    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .populate('participants', USER_FIELDS)
        .populate('group', 'name avatar memberCount')
        .populate({
          path: 'lastMessage',
          populate: { path: 'sender', select: 'username fullName avatar' },
        })
        .sort({ lastActivityAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Conversation.countDocuments(filter),
    ]);

    const convIds = conversations.map((c) => c._id);
    const unreadRows = convIds.length
      ? await Message.aggregate([
          {
            $match: {
              conversation: { $in: convIds },
              sender: { $ne: userId },
              deletedAt: null,
              deletedFor: { $ne: userId },
              readBy: { $ne: userId },
            },
          },
          { $group: { _id: '$conversation', count: { $sum: 1 } } },
        ])
      : [];
    const unreadMap = new Map(unreadRows.map((r) => [String(r._id), r.count]));
    const enriched = conversations.map((c) => ({
      ...c,
      unreadCount: unreadMap.get(String(c._id)) || 0,
    }));

    return { conversations: enriched, total };
  },

  findByIdPopulated(conversationId) {
    return Conversation.findById(conversationId)
      .populate('participants', USER_FIELDS)
      .populate('group', 'name description avatar memberCount')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'username fullName avatar' },
      })
      .lean();
  },
};
