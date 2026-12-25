import { Router } from 'express';
import { realtimeController } from './realtime.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { realtimeAuthLimiter } from '../../middleware/rate-limiter.js';

const router = Router();

router.use(authenticate);

router.get('/auth', realtimeAuthLimiter, realtimeController.auth);

export default router;
