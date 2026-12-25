import rateLimit from 'express-rate-limit';
import env from '../config/env.js';
import { sendError } from '../utils/api-response.js';

const createLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    skip: () => env.NODE_ENV === 'development',
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, 429, message),
  });

export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  message: 'Too many requests, please try again later.',
});

export const messagingLimiter = createLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  message: 'Message rate limit exceeded. Please slow down.',
});

export const aiSummaryLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  message: 'AI summary rate limit exceeded. Please try again later.',
});

export const realtimeAuthLimiter = createLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: 'Too many real-time authentication requests.',
});
