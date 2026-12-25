import { verifyToken } from '@clerk/express';
import env from '../config/env.js';
import { syncUserByClerkId } from '../services/user-sync.service.js';
import { AppError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';

/**
 * Extracts Bearer token from Authorization header, verifies it with Clerk,
 * synchronizes/loads the MongoDB user, and attaches req.user & req.auth.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Missing Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required. Empty Bearer token.', 401);
  }

  let payload;
  try {
    payload = await verifyToken(token, {
      secretKey: env.CLERK_SECRET_KEY,
    });
  } catch {
    throw new AppError('Invalid or expired authentication token.', 401);
  }

  const clerkId = payload?.sub;
  if (!clerkId) {
    throw new AppError('Invalid authentication token payload.', 401);
  }

  const user = await syncUserByClerkId(clerkId);
  if (!user || !user.isActive) {
    throw new AppError('User account is inactive or not found.', 403);
  }

  req.auth = { clerkId, sessionId: payload.sid || null };
  req.user = user;
  return next();
});
