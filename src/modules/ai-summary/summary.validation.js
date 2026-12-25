import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';

export const generateSummarySchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
  body: z
    .object({
      limit: z.coerce.number().int().min(5).max(250).optional().default(100),
      since: z.string().datetime().optional(),
      fromMessageId: objectIdSchema.optional(),
      toMessageId: objectIdSchema.optional(),
    })
    .optional()
    .default({}),
};

export const listSummariesSchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
  query: paginationQuerySchema,
};

export const summaryIdParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
    summaryId: objectIdSchema,
  }),
};

export const updateActionItemSchema = {
  params: z.object({
    groupId: objectIdSchema,
    summaryId: objectIdSchema,
    actionItemId: objectIdSchema,
  }),
  body: z.object({
    completed: z.boolean(),
  }),
};

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const normalizedOptionalObjectId = z
  .preprocess((val) => {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return OBJECT_ID_REGEX.test(trimmed) ? trimmed : null;
  }, objectIdSchema.nullable())
  .optional()
  .default(null);

export const grokSummaryResponseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(4000),
  keyPoints: z.array(z.string().trim().min(1)).default([]),
  decisions: z.array(z.string().trim().min(1)).default([]),
  actionItems: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(300),
        assignedTo: normalizedOptionalObjectId,
      })
    )
    .default([]),
});
