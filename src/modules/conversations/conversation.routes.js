import { Router } from 'express';
import { conversationController } from './conversation.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireConversationAccess } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  conversationIdParamSchema,
  createDirectConversationSchema,
  cursorMessagesQuerySchema,
  listConversationsSchema,
} from './conversation.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listConversationsSchema), conversationController.list);
router.post('/direct', validate(createDirectConversationSchema), conversationController.createDirect);
router.get(
  '/:conversationId',
  validate(conversationIdParamSchema),
  requireConversationAccess,
  conversationController.getById
);
router.get(
  '/:conversationId/messages',
  validate(cursorMessagesQuerySchema),
  requireConversationAccess,
  conversationController.getMessages
);

export default router;
