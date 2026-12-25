import { Router } from 'express';
import { summaryController } from './summary.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireGroupMember } from '../../middleware/authorize.js';
import { aiSummaryLimiter } from '../../middleware/rate-limiter.js';
import { validate } from '../../middleware/validate.js';
import {
  generateSummarySchema,
  listSummariesSchema,
  summaryIdParamSchema,
  updateActionItemSchema,
} from './summary.validation.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post(
  '/',
  aiSummaryLimiter,
  validate(generateSummarySchema),
  requireGroupMember(),
  summaryController.generate
);
router.get(
  '/',
  validate(listSummariesSchema),
  requireGroupMember(),
  summaryController.list
);
router.get(
  '/:summaryId',
  validate(summaryIdParamSchema),
  requireGroupMember(),
  summaryController.getById
);
router.patch(
  '/:summaryId/action-items/:actionItemId',
  validate(updateActionItemSchema),
  requireGroupMember(),
  summaryController.updateActionItem
);

export default router;
