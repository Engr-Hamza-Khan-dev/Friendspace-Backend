export const USER_STATUS = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  AWAY: 'away',
};

export const FRIEND_REQUEST_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

export const CONVERSATION_TYPE = {
  DIRECT: 'direct',
  GROUP: 'group',
};

export const MESSAGE_TYPE = {
  TEXT: 'text',
  IMAGE: 'image',
  FILE: 'file',
  SYSTEM: 'system',
  SUMMARY: 'summary',
};

export const MESSAGE_STATUS = {
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
};

export const GROUP_ROLE = {
  ADMIN: 'admin',
  MEMBER: 'member',
};

export const NOTIFICATION_TYPE = {
  FRIEND_REQUEST: 'friend_request',
  FRIEND_ACCEPTED: 'friend_accepted',
  GROUP_INVITE: 'group_invite',
  GROUP_ADDED: 'group_added',
  GROUP_REMOVED: 'group_removed',
  AI_SUMMARY: 'ai_summary',
};

export const ABLY_EVENTS = {
  MESSAGE_CREATED: 'MESSAGE_CREATED',
  MESSAGE_UPDATED: 'MESSAGE_UPDATED',
  MESSAGE_DELETED: 'MESSAGE_DELETED',
  MESSAGE_READ: 'MESSAGE_READ',
  MESSAGE_DELIVERED: 'MESSAGE_DELIVERED',
  MESSAGE_REACTION_ADDED: 'MESSAGE_REACTION_ADDED',
  MESSAGE_REACTION_REMOVED: 'MESSAGE_REACTION_REMOVED',
  TYPING_STARTED: 'TYPING_STARTED',
  TYPING_STOPPED: 'TYPING_STOPPED',
  USER_ONLINE: 'USER_ONLINE',
  USER_OFFLINE: 'USER_OFFLINE',
  FRIEND_REQUEST_RECEIVED: 'FRIEND_REQUEST_RECEIVED',
  FRIEND_REQUEST_ACCEPTED: 'FRIEND_REQUEST_ACCEPTED',
  CONVERSATION_CREATED: 'CONVERSATION_CREATED',
  GROUP_CREATED: 'GROUP_CREATED',
  GROUP_DELETED: 'GROUP_DELETED',
  GROUP_MEMBER_ADDED: 'GROUP_MEMBER_ADDED',
  GROUP_MEMBER_REMOVED: 'GROUP_MEMBER_REMOVED',
  GROUP_UPDATED: 'GROUP_UPDATED',
  AI_SUMMARY_GENERATED: 'AI_SUMMARY_GENERATED',
  NOTIFICATION_CREATED: 'NOTIFICATION_CREATED',
};

export const ABLY_CHANNELS = {
  conversation: (conversationId) => `conversation:${conversationId}`,
  group: (groupId) => `group:${groupId}`,
  groupPresence: (groupId) => `group:${groupId}:presence`,
  userNotifications: (userId) => `user:${userId}:notifications`,
};
