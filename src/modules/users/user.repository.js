import { User } from '../../models/user.model.js';

const PUBLIC_USER_FIELDS = 'username fullName avatar bio status lastSeen createdAt';

export const userRepository = {
  findById(userId, includePrivate = false) {
    const select = includePrivate
      ? `${PUBLIC_USER_FIELDS} email settings clerkId isActive`
      : PUBLIC_USER_FIELDS;
    return User.findOne({ _id: userId, isActive: true }).select(select).lean();
  },

  findByUsername(username) {
    return User.findOne({ username: username.toLowerCase(), isActive: true }).lean();
  },

  updateById(userId, updates) {
    return User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select(`${PUBLIC_USER_FIELDS} email settings clerkId`)
      .lean();
  },

  async searchUsers(query, excludeUserId, { skip, limit }) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const filter = {
      _id: { $ne: excludeUserId },
      isActive: true,
      $or: [{ username: regex }, { fullName: regex }, { email: regex }],
    };

    const [users, total] = await Promise.all([
      User.find(filter).select(PUBLIC_USER_FIELDS).sort({ username: 1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    return { users, total };
  },
};
