import { Group } from '../../models/group.model.js';
import { GroupMember } from '../../models/group-member.model.js';
import { User } from '../../models/user.model.js';

const USER_FIELDS = 'username fullName avatar status';

export const groupRepository = {
  findActiveUsersByIds(userIds) {
    return User.find({ _id: { $in: userIds }, isActive: true }).select('_id').lean();
  },

  findById(groupId) {
    return Group.findOne({ _id: groupId, isArchived: false }).lean();
  },

  updateById(groupId, updates) {
    return Group.findByIdAndUpdate(groupId, { $set: updates }, { new: true, runValidators: true }).lean();
  },

  async getUserGroups(userId, { skip, limit }) {
    const filter = { user: userId, isActive: true };
    const [memberships, total] = await Promise.all([
      GroupMember.find(filter)
        .populate({
          path: 'group',
          match: { isArchived: false },
          populate: { path: 'conversation', select: '_id lastActivityAt lastMessage' },
        })
        .sort({ joinedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GroupMember.countDocuments(filter),
    ]);

    const groups = memberships
      .filter((m) => m.group)
      .map((m) => ({
        ...m.group,
        myRole: m.role,
        joinedAt: m.joinedAt,
      }));

    return { groups, total };
  },

  async getGroupMembers(groupId, { skip, limit }) {
    const filter = { group: groupId, isActive: true };
    const [members, total] = await Promise.all([
      GroupMember.find(filter)
        .populate('user', USER_FIELDS)
        .sort({ role: 1, joinedAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GroupMember.countDocuments(filter),
    ]);

    return { members, total };
  },
};
