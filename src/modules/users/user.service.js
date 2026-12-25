import { userRepository } from './user.repository.js';
import { AppError } from '../../utils/app-error.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const userService = {
  async getMyProfile(userId) {
    const user = await userRepository.findById(userId, true);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user;
  },

  async updateMyProfile(userId, payload) {
    if (payload.username) {
      const normalized = payload.username.toLowerCase();
      const existing = await userRepository.findByUsername(normalized);
      if (existing && String(existing._id) !== String(userId)) {
        throw new AppError('Username is already taken.', 409);
      }
      payload.username = normalized;
    }

    const updated = await userRepository.updateById(userId, payload);
    if (!updated) {
      throw new AppError('User not found.', 404);
    }
    return updated;
  },

  async searchUsers(queryParams, currentUserId) {
    const { page, limit, skip } = parsePagination(queryParams, { defaultLimit: 20, maxLimit: 50 });
    const { users, total } = await userRepository.searchUsers(queryParams.q, currentUserId, {
      skip,
      limit,
    });
    return {
      users,
      meta: buildPaginationMeta(total, page, limit),
    };
  },

  async getUserById(userId) {
    const user = await userRepository.findById(userId, false);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user;
  },
};
