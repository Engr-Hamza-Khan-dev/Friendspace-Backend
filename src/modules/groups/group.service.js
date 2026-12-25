import mongoose from 'mongoose';
import { groupRepository } from './group.repository.js';
import { Group } from '../../models/group.model.js';
import { GroupMember } from '../../models/group-member.model.js';
import { Conversation } from '../../models/conversation.model.js';
import { ablyService } from '../../services/ably.service.js';
import { AppError } from '../../utils/app-error.js';
import {
  ABLY_CHANNELS,
  ABLY_EVENTS,
  CONVERSATION_TYPE,
  GROUP_ROLE,
} from '../../utils/constants.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';

export const groupService = {
  async createGroup(creator, payload) {
    const uniqueMemberIds = [
      ...new Set(
        (payload.memberIds || []).filter((id) => String(id) !== String(creator._id))
      ),
    ];

    if (uniqueMemberIds.length > 0) {
      const validUsers = await groupRepository.findActiveUsersByIds(uniqueMemberIds);
      if (validUsers.length !== uniqueMemberIds.length) {
        throw new AppError('One or more selected members do not exist or are inactive.', 400);
      }
    }

    const allParticipantIds = [creator._id, ...uniqueMemberIds];
    const session = await mongoose.startSession();
    let createdGroup;
    let createdConversation;

    try {
      await session.withTransaction(async () => {
        const [group] = await Group.create(
          [
            {
              name: payload.name,
              description: payload.description || '',
              avatar: payload.avatar || '',
              createdBy: creator._id,
              memberCount: allParticipantIds.length,
            },
          ],
          { session }
        );

        const [conversation] = await Conversation.create(
          [
            {
              type: CONVERSATION_TYPE.GROUP,
              participants: allParticipantIds,
              group: group._id,
              lastActivityAt: new Date(),
            },
          ],
          { session }
        );

        group.conversation = conversation._id;
        await group.save({ session });

        const memberDocs = [
          { group: group._id, user: creator._id, role: GROUP_ROLE.ADMIN, isActive: true },
          ...uniqueMemberIds.map((userId) => ({
            group: group._id,
            user: userId,
            role: GROUP_ROLE.MEMBER,
            isActive: true,
          })),
        ];

        await GroupMember.insertMany(memberDocs, { session });

        createdGroup = group.toObject();
        createdConversation = conversation.toObject();
      });
    } finally {
      await session.endSession();
    }

    await Promise.all(
      allParticipantIds.map((userId) =>
        ablyService.publish(ABLY_CHANNELS.userNotifications(userId), ABLY_EVENTS.GROUP_CREATED, {
          groupId: createdGroup._id,
          conversationId: createdConversation._id,
          name: createdGroup.name,
          createdBy: creator._id,
        })
      )
    );

    return { group: createdGroup, conversation: createdConversation };
  },

  async listMyGroups(userId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 20, maxLimit: 100 });
    const { groups, total } = await groupRepository.getUserGroups(userId, { skip, limit });
    return { groups, meta: buildPaginationMeta(total, page, limit) };
  },

  async getGroupById(groupId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new AppError('Group not found.', 404);
    }
    return group;
  },

  async updateGroup(groupId, updates) {
    const updated = await groupRepository.updateById(groupId, updates);
    if (!updated) {
      throw new AppError('Group not found.', 404);
    }

    await ablyService.publish(ABLY_CHANNELS.group(groupId), ABLY_EVENTS.GROUP_UPDATED, {
      groupId,
      updates,
    });

    return updated;
  },

  async getMembers(groupId, query) {
    const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
    const { members, total } = await groupRepository.getGroupMembers(groupId, { skip, limit });
    return { members, meta: buildPaginationMeta(total, page, limit) };
  },

  async addMembers(groupId, memberIds, actorId) {
    const group = await groupRepository.findById(groupId);
    if (!group) {
      throw new AppError('Group not found.', 404);
    }

    const uniqueIds = [...new Set(memberIds)];
    const validUsers = await groupRepository.findActiveUsersByIds(uniqueIds);
    if (validUsers.length !== uniqueIds.length) {
      throw new AppError('One or more users do not exist or are inactive.', 400);
    }

    const addedIds = [];
    for (const userId of uniqueIds) {
      const existing = await GroupMember.findOne({ group: groupId, user: userId });
      if (existing && existing.isActive) continue;

      if (existing) {
        existing.isActive = true;
        existing.role = GROUP_ROLE.MEMBER;
        existing.joinedAt = new Date();
        await existing.save();
      } else {
        await GroupMember.create({
          group: groupId,
          user: userId,
          role: GROUP_ROLE.MEMBER,
          isActive: true,
        });
      }
      addedIds.push(userId);
    }

    if (addedIds.length > 0) {
      const activeCount = await GroupMember.countDocuments({ group: groupId, isActive: true });
      await Group.findByIdAndUpdate(groupId, { $set: { memberCount: activeCount } });
      const conversation = await Conversation.findOneAndUpdate(
        { group: groupId },
        { $addToSet: { participants: { $each: addedIds } } },
        { new: true }
      ).lean();

      const payload = {
        groupId,
        conversationId: conversation?._id,
        addedIds,
        addedBy: actorId,
      };
      await ablyService.publish(ABLY_CHANNELS.group(groupId), ABLY_EVENTS.GROUP_MEMBER_ADDED, payload);
      // New members can't hear the group channel yet (no capability), so notify them directly.
      await Promise.all(
        addedIds.map((userId) =>
          ablyService.publish(
            ABLY_CHANNELS.userNotifications(userId),
            ABLY_EVENTS.GROUP_MEMBER_ADDED,
            payload
          )
        )
      );
    }

    return { addedIds };
  },

  async removeMember(groupId, targetUserId, actorId) {
    if (String(targetUserId) === String(actorId)) {
      throw new AppError('Use the leave endpoint to leave the group.', 400);
    }

    const membership = await GroupMember.findOne({
      group: groupId,
      user: targetUserId,
      isActive: true,
    });
    if (!membership) {
      throw new AppError('User is not an active member of this group.', 404);
    }

    membership.isActive = false;
    await membership.save();

    const activeCount = await GroupMember.countDocuments({ group: groupId, isActive: true });
    await Group.findByIdAndUpdate(groupId, { $set: { memberCount: activeCount } });
    await Conversation.findOneAndUpdate(
      { group: groupId },
      { $pull: { participants: targetUserId } }
    );

    const removedPayload = { groupId, userId: targetUserId, removedBy: actorId };
    await ablyService.publish(
      ABLY_CHANNELS.group(groupId),
      ABLY_EVENTS.GROUP_MEMBER_REMOVED,
      removedPayload
    );
    await ablyService.publish(
      ABLY_CHANNELS.userNotifications(targetUserId),
      ABLY_EVENTS.GROUP_MEMBER_REMOVED,
      removedPayload
    );

    return { removedUserId: targetUserId };
  },

  async leaveGroup(groupId, userId) {
    const membership = await GroupMember.findOne({
      group: groupId,
      user: userId,
      isActive: true,
    });
    if (!membership) {
      throw new AppError('You are not an active member of this group.', 404);
    }

    if (membership.role === GROUP_ROLE.ADMIN) {
      const otherAdmins = await GroupMember.countDocuments({
        group: groupId,
        role: GROUP_ROLE.ADMIN,
        isActive: true,
        user: { $ne: userId },
      });
      const otherMembers = await GroupMember.countDocuments({
        group: groupId,
        isActive: true,
        user: { $ne: userId },
      });
      if (otherAdmins === 0 && otherMembers > 0) {
        throw new AppError(
          'Promote another member to admin before leaving the group.',
          400
        );
      }
    }

    membership.isActive = false;
    await membership.save();

    const activeCount = await GroupMember.countDocuments({ group: groupId, isActive: true });
    await Group.findByIdAndUpdate(groupId, { $set: { memberCount: activeCount } });
    await Conversation.findOneAndUpdate(
      { group: groupId },
      { $pull: { participants: userId } }
    );

    await ablyService.publish(ABLY_CHANNELS.group(groupId), ABLY_EVENTS.GROUP_MEMBER_REMOVED, {
      groupId,
      userId,
      left: true,
    });

    return { leftGroupId: groupId };
  },

  async updateMemberRole(groupId, targetUserId, role) {
    const membership = await GroupMember.findOne({
      group: groupId,
      user: targetUserId,
      isActive: true,
    });
    if (!membership) {
      throw new AppError('Group member not found.', 404);
    }

    membership.role = role;
    await membership.save();
    return membership;
  },

  async deleteGroup(groupId, userId) {
    const group = await Group.findById(groupId);
    if (!group) {
      throw new AppError('Group not found.', 404);
    }

    const membership = await GroupMember.findOne({
      group: groupId,
      user: userId,
      isActive: true,
    });
    if (!membership || membership.role !== GROUP_ROLE.ADMIN) {
      throw new AppError('Only a group admin can delete the group.', 403);
    }

    const members = await GroupMember.find({ group: groupId, isActive: true })
      .select('user')
      .lean();
    const conversation = await Conversation.findOne({ group: groupId }).select('_id').lean();

    await Promise.all([
      GroupMember.deleteMany({ group: groupId }),
      Conversation.deleteMany({ group: groupId }),
      Group.findByIdAndDelete(groupId),
    ]);

    await Promise.all(
      members.map((m) =>
        ablyService.publish(ABLY_CHANNELS.userNotifications(m.user), ABLY_EVENTS.GROUP_DELETED, {
          groupId,
          conversationId: conversation?._id,
          deletedBy: userId,
        })
      )
    );

    return { deleted: true, groupId };
  },
};
