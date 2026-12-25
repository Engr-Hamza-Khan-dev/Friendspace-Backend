import { Router } from 'express';
import { groupController } from './group.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireGroupAdmin, requireGroupMember } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  addGroupMembersSchema,
  createGroupSchema,
  groupIdParamSchema,
  groupMemberParamSchema,
  listGroupsQuerySchema,
  updateGroupSchema,
  updateMemberRoleSchema,
} from './group.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createGroupSchema), groupController.create);
router.get('/', validate(listGroupsQuerySchema), groupController.listMyGroups);

router.get(
  '/:groupId',
  validate(groupIdParamSchema),
  requireGroupMember(),
  groupController.getById
);
router.patch(
  '/:groupId',
  validate(updateGroupSchema),
  requireGroupAdmin,
  groupController.update
);
router.get(
  '/:groupId/members',
  validate(groupIdParamSchema),
  requireGroupMember(),
  groupController.getMembers
);
router.post(
  '/:groupId/members',
  validate(addGroupMembersSchema),
  requireGroupAdmin,
  groupController.addMembers
);
router.delete(
  '/:groupId/members/:userId',
  validate(groupMemberParamSchema),
  requireGroupAdmin,
  groupController.removeMember
);
router.post(
  '/:groupId/leave',
  validate(groupIdParamSchema),
  requireGroupMember(),
  groupController.leave
);
router.patch(
  '/:groupId/members/:userId/role',
  validate(updateMemberRoleSchema),
  requireGroupAdmin,
  groupController.updateRole
);

export default router;
