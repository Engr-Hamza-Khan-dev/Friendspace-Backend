import { GroupMember } from '../models/group-member.model.js';
import { Conversation } from '../models/conversation.model.js';
import { AppError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';
import { CONVERSATION_TYPE, GROUP_ROLE } from '../utils/constants.js';

/**
 * Ensures the authenticated user is an active member of :groupId.
 * Optionally enforces specific group roles (e.g. ['admin']).
 * @param {string[]} allowedRoles
 */
export function requireGroupMember(allowedRoles = []) {
  return asyncHandler(async (req, _res, next) => {
    const groupId = req.params.groupId;
    const membership = await GroupMember.findOne({
      group: groupId,
      user: req.user._id,
      isActive: true,
    }).lean();

    if (!membership) {
      throw new AppError('You are not a member of this group.', 403);
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new AppError('Insufficient group permissions.', 403);
    }

    req.groupMembership = membership;
    return next();
  });
}

export const requireGroupAdmin = requireGroupMember([GROUP_ROLE.ADMIN]);

/**
 * Ensures the authenticated user is authorized to access :conversationId.
 */
export const requireConversationAccess = asyncHandler(async (req, _res, next) => {
  const conversationId = req.params.conversationId || req.body.conversationId;
  const conversation = await Conversation.findById(conversationId).lean();

  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }

  if (conversation.type === CONVERSATION_TYPE.GROUP && conversation.group) {
    const membership = await GroupMember.findOne({
      group: conversation.group,
      user: req.user._id,
      isActive: true,
    }).lean();

    if (!membership) {
      throw new AppError('You are not authorized to access this group conversation.', 403);
    }
  } else {
    const isParticipant = conversation.participants.some(
      (participantId) => String(participantId) === String(req.user._id)
    );
    if (!isParticipant) {
      throw new AppError('You are not authorized to access this conversation.', 403);
    }
  }

  req.conversation = conversation;
  return next();
});
