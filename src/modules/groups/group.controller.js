import { groupService } from './group.service.js';
import { sendSuccess } from '../../utils/api-response.js';
import { asyncHandler } from '../../utils/async-handler.js';

export const groupController = {
  create: asyncHandler(async (req, res) => {
    const result = await groupService.createGroup(req.user, req.body);
    return sendSuccess(res, 201, 'Group created successfully', result);
  }),

  listMyGroups: asyncHandler(async (req, res) => {
    const { groups, meta } = await groupService.listMyGroups(req.user._id, req.query);
    return sendSuccess(res, 200, 'Groups retrieved successfully', { groups }, meta);
  }),

  getById: asyncHandler(async (req, res) => {
    const group = await groupService.getGroupById(req.params.groupId);
    return sendSuccess(res, 200, 'Group retrieved successfully', { group });
  }),

  update: asyncHandler(async (req, res) => {
    const group = await groupService.updateGroup(req.params.groupId, req.body);
    return sendSuccess(res, 200, 'Group updated successfully', { group });
  }),

  getMembers: asyncHandler(async (req, res) => {
    const { members, meta } = await groupService.getMembers(req.params.groupId, req.query);
    return sendSuccess(res, 200, 'Group members retrieved successfully', { members }, meta);
  }),

  addMembers: asyncHandler(async (req, res) => {
    const result = await groupService.addMembers(
      req.params.groupId,
      req.body.memberIds,
      req.user._id
    );
    return sendSuccess(res, 200, 'Group members added successfully', result);
  }),

  removeMember: asyncHandler(async (req, res) => {
    const result = await groupService.removeMember(
      req.params.groupId,
      req.params.userId,
      req.user._id
    );
    return sendSuccess(res, 200, 'Group member removed successfully', result);
  }),

  leave: asyncHandler(async (req, res) => {
    const result = await groupService.leaveGroup(req.params.groupId, req.user._id);
    return sendSuccess(res, 200, 'Left group successfully', result);
  }),

  updateRole: asyncHandler(async (req, res) => {
    const membership = await groupService.updateMemberRole(
      req.params.groupId,
      req.params.userId,
      req.body.role
    );
    return sendSuccess(res, 200, 'Member role updated successfully', { membership });
  }),
};
