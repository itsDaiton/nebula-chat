import { z } from 'zod';
import { paginationConfig } from '@server/config/pagination.config';
import { isoDateTimeSchema } from '@server/utils/isoDateTimeSchema';

export const USER_STATUSES = [
  'registered',
  'unverified',
  'admin',
  'banned',
  'pendingDeletion',
  'guest',
] as const;

const USER_SORTS = ['createdAt', 'lastActiveAt', 'messagesSent'] as const;

export const listUsersQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .describe('Case-insensitive text to find in the name or email'),
  // A key given once arrives as a string, so it is wrapped before the array is checked.
  status: z
    .preprocess(
      (value) => (value === undefined || Array.isArray(value) ? value : [value]),
      z.array(z.enum(USER_STATUSES)).min(1).max(USER_STATUSES.length).optional(),
    )
    .describe(
      'Only Users in one of these statuses, as a repeated key; without it every User but Guests is listed',
    ),
  role: z
    .enum(['admin', 'user'])
    .optional()
    .describe('Only Users with this raw role, whatever their status'),
  banned: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .describe(
      '`true` for Users under an active ban only, `false` for the rest, Pending-deletion included',
    ),
  sortBy: z
    .enum(USER_SORTS)
    .default('createdAt')
    .describe('`lastActiveAt` is the last update to the account until activity is tracked'),
  order: z.enum(['asc', 'desc']).default('desc'),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(paginationConfig.maxLimit)
    .default(paginationConfig.defaultLimit)
    .describe(
      `Number of Users to fetch (1-${String(paginationConfig.maxLimit)}, default ${String(paginationConfig.defaultLimit)})`,
    ),
  cursor: z.uuid().optional().describe('The `nextCursor` of the previous page'),
});

export const userIdParamsSchema = z.object({ id: z.uuid().describe('The User id') });

const userSummaryShape = {
  id: z.uuid(),
  // A Guest's generated address may lack a TLD (`temp-…@localhost`), which z.email() rejects.
  email: z.string(),
  name: z.string(),
  status: z
    .enum(USER_STATUSES)
    .describe('The first that applies: guest, banned, admin, unverified, registered'),
  role: z
    .enum(['admin', 'user'])
    .describe('The raw role; `status` hides it for a banned or Pending-deletion Admin'),
  twoFactorEnabled: z.boolean(),
  messagesSent: z.number().int().describe('Messages the User sent, across their Sessions'),
  sessionsCount: z.number().int().describe('Sessions the User owns, archived ones included'),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
};

const userSummarySchema = z.object(userSummaryShape).meta({ id: 'AdminUserSummary' });

export const userPageSchema = z
  .object({
    users: z.array(userSummarySchema).max(paginationConfig.maxLimit),
    nextCursor: z.uuid().nullable(),
    hasMore: z.boolean(),
  })
  .meta({ id: 'AdminUserPage' });

export const userDetailSchema = z
  .object({
    ...userSummaryShape,
    ban: z
      .object({
        reason: z
          .string()
          .nullable()
          .describe('What the banned User sees when they try to sign in'),
        note: z.string().nullable().describe('Internal; never shown to the User'),
        expiresAt: isoDateTimeSchema.nullable().describe('`null` for a ban with no end'),
      })
      .nullable()
      .describe('`null` unless the User is banned now'),
    pendingDeletionAt: isoDateTimeSchema
      .nullable()
      .describe(
        'When the User asked to delete the account; it is Purged 30 days later. `null` unless pending',
      ),
  })
  .meta({ id: 'AdminUserDetail' });

export const listUserSessionsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(paginationConfig.maxLimit)
    .default(paginationConfig.defaultLimit)
    .describe(
      `Number of Sessions to fetch (1-${String(paginationConfig.maxLimit)}, default ${String(paginationConfig.defaultLimit)})`,
    ),
  cursor: z.uuid().optional().describe('The `nextCursor` of the previous page'),
});
