import { Router } from 'express';
import { userController } from './user.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  searchUsersSchema,
  updateProfileSchema,
  userIdParamSchema,
} from './user.validation.js';

const router = Router();

router.use(authenticate);

router.get('/me', userController.getMe);
router.patch('/me', validate(updateProfileSchema), userController.updateMe);
router.get('/search', validate(searchUsersSchema), userController.search);
router.get('/:userId', validate(userIdParamSchema), userController.getById);

export default router;
