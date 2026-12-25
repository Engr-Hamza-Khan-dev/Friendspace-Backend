import crypto from 'node:crypto';
import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';
import env from '../config/env.js';
import { getDatabaseStatus } from '../config/database.js';
import { GroupMember } from '../models/group-member.model.js';
import { objectIdSchema } from '../validators/common.validation.js';
import { userService } from '../modules/users/user.service.js';
import { friendService } from '../modules/friends/friend.service.js';
import { conversationService } from '../modules/conversations/conversation.service.js';
import { messageService } from '../modules/messages/message.service.js';
import { groupService } from '../modules/groups/group.service.js';
import { summaryService } from '../modules/ai-summary/summary.service.js';
import { notificationService } from '../modules/notifications/notification.service.js';
import { realtimeService } from '../modules/realtime/realtime.service.js';
import { requireAuth } from './context.js';

function parseLiteral(ast) {
  switch (ast.kind) {
    case Kind.STRING:
    case Kind.BOOLEAN:
      return ast.value;
    case Kind.INT:
    case Kind.FLOAT:
      return Number(ast.value);
    case Kind.OBJECT: {
      const value = Object.create(null);
      for (const field of ast.fields) {
        value[field.name.value] = parseLiteral(field.value);
      }
      return value;
    }
    case Kind.LIST:
      return ast.values.map(parseLiteral);
    case Kind.NULL:
      return null;
    default:
      return null;
  }
}

const JSONScalar = new GraphQLScalarType({
  name: 'JSON',
  description: 'Arbitrary JSON value',
  serialize: (value) => value,
  parseValue: (value) => value,
  parseLiteral,
});

function assertValidObjectId(id) {
  const parsed = objectIdSchema.safeParse(id);
  if (!parsed.success) {
    throw new GraphQLError('Invalid ID format.', {
      extensions: { code: 'BAD_USER_INPUT', http: { status: 400 } },
    });
  }
  return parsed.data;
}

async function requireGroupMember(groupId, userId) {
  const membership = await GroupMember.findOne({
    group: groupId,
    user: userId,
    isActive: true,
  }).lean();

  if (!membership) {
    throw new GraphQLError('You are not a member of this group.', {
      extensions: { code: 'FORBIDDEN', http: { status: 403 } },
    });
  }

  return membership;
}

export const resolvers = {
  JSON: JSONScalar,

  Query: {
    health: () => ({
      status: 'ok',
      environment: env.NODE_ENV,
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    }),

    me: async (_parent, _args, ctx) => {
      const user = requireAuth(ctx);
      return userService.getMyProfile(user._id);
    },

    user: async (_parent, { userId }, ctx) => {
      requireAuth(ctx);
      return userService.getUserById(userId);
    },

    searchUsers: async (_parent, { q, page = 1, limit = 20 }, ctx) => {
      const user = requireAuth(ctx);
      const { users, meta } = await userService.searchUsers({ q, page, limit }, user._id);
      return { users, meta };
    },

    friends: async (_parent, { page = 1, limit = 50 }, ctx) => {
      const user = requireAuth(ctx);
      const { friends, meta } = await friendService.getFriends(user._id, { page, limit });
      return { friends, meta };
    },

    receivedFriendRequests: async (_parent, { page = 1, limit = 50 }, ctx) => {
      const user = requireAuth(ctx);
      const { requests, meta } = await friendService.getReceivedRequests(user._id, { page, limit });
      return { requests, meta };
    },

    sentFriendRequests: async (_parent, { page = 1, limit = 50 }, ctx) => {
      const user = requireAuth(ctx);
      const { requests, meta } = await friendService.getSentRequests(user._id, { page, limit });
      return { requests, meta };
    },

    conversations: async (_parent, { page = 1, limit = 50 }, ctx) => {
      const user = requireAuth(ctx);
      const { conversations, meta } = await conversationService.listConversations(user._id, { page, limit });
      return { conversations, meta };
    },

    conversation: async (_parent, { conversationId }, ctx) => {
      requireAuth(ctx);
      return conversationService.getConversationById(conversationId);
    },

    messages: async (_parent, { conversationId, page = 1, limit = 50 }, ctx) => {
      requireAuth(ctx);
      const { messages, meta } = await messageService.getConversationMessages(conversationId, { page, limit });
      return { messages, meta };
    },

    groups: async (_parent, { page = 1, limit = 50 }, ctx) => {
      const user = requireAuth(ctx);
      const { groups, meta } = await groupService.listMyGroups(user._id, { page, limit });
      return { groups, meta };
    },

    group: async (_parent, { groupId }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return groupService.getGroupById(validGroupId);
    },

    groupMembers: async (_parent, { groupId }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return groupService.getMembers(validGroupId, {});
    },

    summaries: async (_parent, { groupId, page = 1, limit = 20 }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      const { summaries, meta } = await summaryService.listSummaries(validGroupId, { page, limit });
      return { summaries, meta };
    },

    summary: async (_parent, { groupId, summaryId }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      const validSummaryId = assertValidObjectId(summaryId);
      await requireGroupMember(validGroupId, user._id);
      return summaryService.getSummaryById(validGroupId, validSummaryId);
    },

    notifications: async (_parent, { page = 1, limit = 30 }, ctx) => {
      const user = requireAuth(ctx);
      const { notifications, unreadCount, meta } = await notificationService.listNotifications(user._id, { page, limit });
      return { notifications, unreadCount, meta };
    },

    realtimeAuth: async (_parent, _args, ctx) => {
      const user = requireAuth(ctx);
      return realtimeService.createAuthTokenRequest(user._id);
    },
  },

  Mutation: {
    updateProfile: async (_parent, { input }, ctx) => {
      const user = requireAuth(ctx);
      return userService.updateMyProfile(user._id, input || {});
    },

    sendFriendRequest: async (_parent, { recipientId }, ctx) => {
      const user = requireAuth(ctx);
      return friendService.sendRequest(user, recipientId);
    },

    acceptFriendRequest: async (_parent, { requestId }, ctx) => {
      const user = requireAuth(ctx);
      return friendService.acceptRequest(requestId, user);
    },

    rejectFriendRequest: async (_parent, { requestId }, ctx) => {
      const user = requireAuth(ctx);
      return friendService.rejectRequest(requestId, user._id);
    },

    cancelFriendRequest: async (_parent, { requestId }, ctx) => {
      const user = requireAuth(ctx);
      return friendService.cancelRequest(requestId, user._id);
    },

    removeFriend: async (_parent, { friendId }, ctx) => {
      const user = requireAuth(ctx);
      return friendService.removeFriend(user._id, friendId);
    },

    createDirectConversation: async (_parent, { recipientId }, ctx) => {
      const user = requireAuth(ctx);
      return conversationService.getOrCreateDirect(user._id, recipientId);
    },

    sendMessage: async (_parent, { input }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.sendMessage(user, input || {});
    },

    editMessage: async (_parent, { messageId, content }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.editMessage(messageId, user._id, content);
    },

    deleteMessage: async (_parent, { messageId, scope }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.deleteMessage(messageId, user._id, scope);
    },

    addReaction: async (_parent, { messageId, emoji }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.addReaction(messageId, user._id, emoji);
    },

    removeReaction: async (_parent, { messageId, emoji }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.removeReaction(messageId, user._id, emoji);
    },

    markMessageRead: async (_parent, { messageId }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.markMessageRead(messageId, user._id);
    },

    markConversationRead: async (_parent, { conversationId }, ctx) => {
      const user = requireAuth(ctx);
      return messageService.markConversationRead(conversationId, user._id);
    },

    createGroup: async (_parent, { input }, ctx) => {
      const user = requireAuth(ctx);
      return groupService.createGroup(user, input || {});
    },

    updateGroup: async (_parent, { groupId, input }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return groupService.updateGroup(validGroupId, input || {});
    },

    addGroupMember: async (_parent, { groupId, userId }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return groupService.addMembers(validGroupId, [userId], user._id);
    },

    removeGroupMember: async (_parent, { groupId, userId }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return groupService.removeMember(validGroupId, userId, user._id);
    },

    leaveGroup: async (_parent, { groupId }, ctx) => {
      const user = requireAuth(ctx);
      return groupService.leaveGroup(groupId, user._id);
    },

    deleteGroup: async (_parent, { groupId }, ctx) => {
      const user = requireAuth(ctx);
      return groupService.deleteGroup(groupId, user._id);
    },

    generateSummary: async (_parent, { groupId, messageLimit }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      await requireGroupMember(validGroupId, user._id);
      return summaryService.generateSummary(validGroupId, user, { limit: messageLimit });
    },

    toggleActionItem: async (_parent, { groupId, summaryId, itemId, completed }, ctx) => {
      const user = requireAuth(ctx);
      const validGroupId = assertValidObjectId(groupId);
      const validSummaryId = assertValidObjectId(summaryId);
      const validItemId = assertValidObjectId(itemId);
      await requireGroupMember(validGroupId, user._id);
      return summaryService.updateActionItem(validGroupId, validSummaryId, validItemId, completed);
    },

    markAllNotificationsRead: async (_parent, _args, ctx) => {
      const user = requireAuth(ctx);
      return notificationService.markAllAsRead(user._id);
    },

    uploadImage: async (_parent, { dataUrl, folder = 'friendspace' }, ctx) => {
      requireAuth(ctx);
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;
      if (!cloudName || !apiKey || !apiSecret) {
        throw new Error('Cloudinary is not configured on the backend.');
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto
        .createHash('sha1')
        .update(paramsToSign)
        .digest('hex');

      const formData = new FormData();
      formData.append('file', dataUrl);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('folder', folder);
      formData.append('signature', signature);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );
      const data = await response.json();
      if (!response.ok || !data.secure_url) {
        throw new Error(data?.error?.message || 'Cloudinary upload failed');
      }
      return { url: data.secure_url, publicId: data.public_id };
    },

    markNotificationRead: async (_parent, { notificationId }, ctx) => {
      const user = requireAuth(ctx);
      return notificationService.markAsRead(notificationId, user._id);
    },
  },
};
