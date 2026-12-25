import { Conversation } from '../../models/conversation.model.js';
import { GroupMember } from '../../models/group-member.model.js';
import { ablyService } from '../../services/ably.service.js';
import { ABLY_CHANNELS, CONVERSATION_TYPE } from '../../utils/constants.js';

export const realtimeService = {
  /**
   * Builds least-privilege Ably channel capabilities for the authenticated user.
   * Users can only subscribe to their own notification channel, their direct/group
   * conversation channels, and presence on groups they belong to.
   * @param {string} userId
   */
  async buildUserCapabilities(userId) {
    const memberships = await GroupMember.find({ user: userId, isActive: true })
      .select('group')
      .lean();
    const groupIds = memberships.map((m) => String(m.group));

    const conversations = await Conversation.find({
      $or: [
        { type: CONVERSATION_TYPE.DIRECT, participants: userId },
        { type: CONVERSATION_TYPE.GROUP, group: { $in: groupIds } },
      ],
    })
      .select('_id')
      .lean();

    const capability = {
      [ABLY_CHANNELS.userNotifications(userId)]: ['subscribe'],
    };

    for (const conv of conversations) {
      capability[ABLY_CHANNELS.conversation(conv._id)] = ['subscribe', 'presence'];
    }

    for (const groupId of groupIds) {
      capability[ABLY_CHANNELS.group(groupId)] = ['subscribe'];
      capability[ABLY_CHANNELS.groupPresence(groupId)] = ['subscribe', 'presence'];
    }

    return capability;
  },

  async createAuthTokenRequest(userId) {
    const capability = await this.buildUserCapabilities(userId);
    return ablyService.createTokenRequest(userId, capability);
  },
};
