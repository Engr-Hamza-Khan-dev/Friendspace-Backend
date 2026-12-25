import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';

export const createDirectConversationSchema = {
  body: z.object({
    participantId: objectIdSchema,
  }),
};

export const conversationIdParamSchema = {
  params: z.object({
    conversationId: objectIdSchema,
  }),
};

export const listConversationsSchema = {
  query: paginationQuerySchema,
};

export const cursorMessagesQuerySchema = {
  params: z.object({
    conversationId: objectIdSchema,
  }),
  query: z.object({
    cursor: objectIdSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};
