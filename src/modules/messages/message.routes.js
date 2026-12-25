import { Router } from 'express';
import { messageController } from './message.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { messagingLimiter } from '../../middleware/rate-limiter.js';
import { validate } from '../../middleware/validate.js';
import {
  addReactionSchema,
  editMessageSchema,
  messageIdParamSchema,
  removeReactionSchema,
  sendMessageSchema,
} from './message.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', messagingLimiter, validate(sendMessageSchema), messageController.send);
router.patch('/:messageId', validate(editMessageSchema), messageController.edit);
router.delete('/:messageId', validate(messageIdParamSchema), messageController.remove);
router.post('/:messageId/reactions', validate(addReactionSchema), messageController.addReaction);
router.delete(
  '/:messageId/reactions/:reactionId',
  validate(removeReactionSchema),
  messageController.removeReaction
);
router.patch('/:messageId/read', validate(messageIdParamSchema), messageController.markRead);
router.patch(
  '/:messageId/delivered',
  validate(messageIdParamSchema),
  messageController.markDelivered
);

export default router;
