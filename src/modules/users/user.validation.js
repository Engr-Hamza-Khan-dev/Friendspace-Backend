import { z } from 'zod';
import { objectIdSchema } from '../../validators/common.validation.js';
import { USER_STATUS } from '../../utils/constants.js';

export const updateProfileSchema = {
  body: z.object({
    username: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, _, ., -')
      .optional(),
    fullName: z.string().trim().max(120).optional(),
    bio: z.string().trim().max(300).optional(),
    avatar: z.string().url().or(z.literal('')).optional(),
    status: z.enum(Object.values(USER_STATUS)).optional(),
    settings: z.record(z.unknown()).optional(),
  }),
};

export const searchUsersSchema = {
  query: z.object({
    q: z.string().trim().min(1, 'Search query is required').max(100),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional(),
  }),
};

export const userIdParamSchema = {
  params: z.object({
    userId: objectIdSchema,
  }),
};
