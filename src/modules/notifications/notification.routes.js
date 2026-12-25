import { Router } from 'express';
import { z } from 'zod';
import { notificationController } from './notification.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: paginationQuerySchema }), notificationController.list);
router.patch('/read-all', notificationController.markAllRead);
router.patch(
  '/:notificationId/read',
  validate({ params: z.object({ notificationId: objectIdSchema }) }),
  notificationController.markRead
);

export default router;
