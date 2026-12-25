import { getAblyClient } from '../config/ably.js';
import { logger } from '../middleware/request-logger.js';

export const ablyService = {
  /**
   * Publishes an event to a specific Ably channel.
   * Failures are logged but do not throw, so database writes are never rolled back by Ably outages.
   * @param {string} channelName
   * @param {string} eventName
   * @param {object} data
   */
  async publish(channelName, eventName, data) {
    try {
      const ably = getAblyClient();
      const channel = ably.channels.get(channelName);
      await channel.publish(eventName, {
        event: eventName,
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.warn(
        { err: error.message, channelName, eventName },
        'Failed to publish Ably event'
      );
    }
  },

  /**
   * Generates a scoped Ably TokenRequest for an authenticated client.
   * @param {string} clientId
   * @param {Record<string, string[]>} capability
   */
  async createTokenRequest(clientId, capability) {
    const ably = getAblyClient();
    return ably.auth.createTokenRequest({
      clientId: String(clientId),
      capability: JSON.stringify(capability),
      ttl: 60 * 60 * 1000, // 1 hour
    });
  },
};
