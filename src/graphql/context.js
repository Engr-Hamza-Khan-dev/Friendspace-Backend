import { GraphQLError } from 'graphql';
import { verifyToken } from '@clerk/express';
import env from '../config/env.js';
import { syncUserByClerkId } from '../services/user-sync.service.js';

/**
 * Builds GraphQL request context with optional Clerk authentication.
 * Individual resolvers call requireAuth(ctx) for protected operations.
 */
export async function createGraphQLContext({ request }) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { user: null, auth: null };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { user: null, auth: null };
  }

  try {
    const payload = await verifyToken(token, {
      secretKey: env.CLERK_SECRET_KEY,
    });
    const clerkId = payload?.sub;
    if (!clerkId) {
      return { user: null, auth: null };
    }
    const user = await syncUserByClerkId(clerkId);
    if (!user || !user.isActive) {
      return { user: null, auth: null };
    }
    return {
      user,
      auth: { clerkId, sessionId: payload.sid || null },
    };
  } catch {
    return { user: null, auth: null };
  }
}

export function requireAuth(ctx) {
  if (!ctx?.user) {
    throw new GraphQLError('Authentication required. Missing or invalid Bearer token.', {
      extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } },
    });
  }
  return ctx.user;
}
