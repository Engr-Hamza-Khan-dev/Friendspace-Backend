import { z } from 'zod';
import { objectIdSchema, paginationQuerySchema } from '../../validators/common.validation.js';
import { GROUP_ROLE } from '../../utils/constants.js';

export const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).optional().default(''),
    avatar: z.string().url().or(z.literal('')).optional().default(''),
    memberIds: z.array(objectIdSchema).max(100).optional().default([]),
  }),
};

export const groupIdParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
};

export const updateGroupSchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    avatar: z.string().url().or(z.literal('')).optional(),
  }),
};

export const addGroupMembersSchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
  body: z.object({
    memberIds: z.array(objectIdSchema).min(1).max(50),
  }),
};

export const groupMemberParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
    userId: objectIdSchema,
  }),
};

export const updateMemberRoleSchema = {
  params: z.object({
    groupId: objectIdSchema,
    userId: objectIdSchema,
  }),
  body: z.object({
    role: z.enum([GROUP_ROLE.ADMIN, GROUP_ROLE.MEMBER]),
  }),
};

export const listGroupsQuerySchema = {
  query: paginationQuerySchema,
};
