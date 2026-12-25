import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';

export const sendFriendRequestSchema = {
  body: z.object({
    receiverId: objectIdSchema,
  }),
};

export const requestIdParamSchema = {
  params: z.object({
    requestId: objectIdSchema,
  }),
};

export const friendIdParamSchema = {
  params: z.object({
    friendId: objectIdSchema,
  }),
};

export const friendListQuerySchema = {
  query: paginationQuerySchema,
};
