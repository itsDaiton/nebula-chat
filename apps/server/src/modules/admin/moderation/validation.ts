import { z } from 'zod';
import { USER_ROLES } from '@nebula-chat/contracts';

export const setRoleSchema = z.object({
  role: z.enum(USER_ROLES).describe('`admin` grants the role, `user` revokes it'),
});

export const banUserSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .optional()
    .describe('Shown to the User when they try to sign in'),
  note: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .optional()
    .describe('Internal; only Admins see it, in the User detail and the Audit log'),
  expiresAt: z.iso
    .datetime()
    .refine((value) => new Date(value) > new Date(), 'The end of a ban must be in the future.')
    .optional()
    .describe('When the ban ends; without it the ban lasts until an Admin lifts it'),
});
