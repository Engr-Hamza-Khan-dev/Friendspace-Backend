import { Router } from 'express';
import { friendController } from './friend.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  friendIdParamSchema,
  friendListQuerySchema,
  requestIdParamSchema,
  sendFriendRequestSchema,
} from './friend.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(friendListQuerySchema), friendController.getFriends);
router.post('/requests', validate(sendFriendRequestSchema), friendController.sendRequest);
router.get('/requests/received', validate(friendListQuerySchema), friendController.getReceivedRequests);
router.get('/requests/sent', validate(friendListQuerySchema), friendController.getSentRequests);
router.patch('/requests/:requestId/accept', validate(requestIdParamSchema), friendController.acceptRequest);
router.patch('/requests/:requestId/reject', validate(requestIdParamSchema), friendController.rejectRequest);
router.delete('/requests/:requestId', validate(requestIdParamSchema), friendController.cancelRequest);
router.delete('/:friendId', validate(friendIdParamSchema), friendController.removeFriend);

export default router;
