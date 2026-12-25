import { createClerkClient } from '@clerk/express';
import env from './env.js';

let clerkClientInstance = null;

/**
 * Returns a singleton Clerk client instance.
 */
export function getClerkClient() {
  if (!clerkClientInstance) {
    clerkClientInstance = createClerkClient({
      secretKey: env.CLERK_SECRET_KEY,
      publishableKey: env.CLERK_PUBLISHABLE_KEY,
    });
  }
  return clerkClientInstance;
}
