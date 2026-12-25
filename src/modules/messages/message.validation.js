import { z } from 'zod';
import { objectIdSchema } from '../../validators/common.validation.js';
import { MESSAGE_TYPE } from '../../utils/constants.js';

const attachmentSchema = z.object({
  url: z.string().url(),
  name: z.string().trim().max(255).optional(),
  mimeType: z.string().trim().max(120).optional(),
  size: z.number().int().min(0).optional(),
});

export const sendMessageSchema = {
  body: z
    .object({
      conversationId: objectIdSchema,
      content: z.string().trim().max(5000).optional().default(''),
      type: z
        .enum([MESSAGE_TYPE.TEXT, MESSAGE_TYPE.IMAGE, MESSAGE_TYPE.FILE])
        .optional()
        .default(MESSAGE_TYPE.TEXT),
      attachments: z.array(attachmentSchema).max(10).optional().default([]),
      replyTo: objectIdSchema.optional().nullable(),
      clientMessageId: z.string().trim().max(100).optional().nullable(),
    })
    .refine(
      (data) => data.content.length > 0 || data.attachments.length > 0,
      'Message must contain content or at least one attachment.'
    ),
};

export const editMessageSchema = {
  params: z.object({
    messageId: objectIdSchema,
  }),
  body: z.object({
    content: z.string().trim().min(1, 'Message content cannot be empty').max(5000),
  }),
};

export const messageIdParamSchema = {
  params: z.object({
    messageId: objectIdSchema,
  }),
};

export const addReactionSchema = {
  params: z.object({
    messageId: objectIdSchema,
  }),
  body: z.object({
    emoji: z.string().trim().min(1).max(32),
  }),
};

export const removeReactionSchema = {
  params: z.object({
    messageId: objectIdSchema,
    reactionId: objectIdSchema,
  }),
};
