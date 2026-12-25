import { createHttpClient } from '@ably/pubsub-server';
import env from './env.js';

let ablyRestClient = null;

/**
 * Returns a singleton Ably REST client for server-side publishing and token generation.
 * Never expose ABLY_API_KEY to the frontend.
 */
export function getAblyClient() {
  if (!env.ABLY_API_KEY) {
    throw new Error('ABLY_API_KEY is not configured.');
  }
  if (!ablyRestClient) {
    ablyRestClient = createHttpClient({ key: env.ABLY_API_KEY });
  }
  return ablyRestClient;
}
