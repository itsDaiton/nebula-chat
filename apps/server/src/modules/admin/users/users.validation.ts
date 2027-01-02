import { z } from 'zod';
import { USER_ROLES } from '@nebula-chat/contracts';
import { isoDateTimeSchema } from '@server/utils/time/isoDate';
import { pageSchema } from '@server/utils/query/pagination';
import { booleanQuery } from '@server/utils/query/boolean';
import { idParams } from '@server/utils/query/idParams';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';
import { orderQuery } from '@server/utils/query/order';
import { repeatedQuery } from '@server/utils/query/repeated';
import { searchQuery } from '@server/utils/query/search';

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
  search: searchQuery.optional().describe('Case-insensitive text to find in the name or email'),
  status: repeatedQuery(z.enum(USER_STATUSES), USER_STATUSES.length).describe(
    'Only Users in one of these statuses, as a repeated key; without it every User but Guests is listed',
  ),
  role: z
    .enum(USER_ROLES)
    .optional()
    .describe('Only Users with this raw role, whatever their status'),
  banned: booleanQuery()
    .optional()
    .describe(
      '`true` for Users under an active ban only, `false` for the rest, Pending-deletion included',
    ),
  sortBy: z
    .enum(USER_SORTS)
    .default('createdAt')
    .describe('`lastActiveAt` is the last update to the account until activity is tracked'),
  order: orderQuery(),
  limit: limitQuery('Users'),
  cursor: cursorQuery(),
});

export const userIdParamsSchema = idParams('id', 'The User id');

const userSummaryShape = {
  id: z.uuid(),
  // A Guest's generated address may lack a TLD (`temp-…@localhost`), which z.email() rejects.
  email: z.string(),
  name: z.string(),
  status: z
    .enum(USER_STATUSES)
    .describe('The first that applies: guest, banned, admin, unverified, registered'),
  role: z
    .enum(USER_ROLES)
    .describe('The raw role; `status` hides it for a banned or Pending-deletion Admin'),
  twoFactorEnabled: z.boolean(),
  messagesSent: z.number().int().describe('Messages the User sent, across their Sessions'),
  sessionsCount: z.number().int().describe('Sessions the User owns, archived ones included'),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
};

const userSummarySchema = z.object(userSummaryShape).meta({ id: 'AdminUserSummary' });

export const userPageSchema = pageSchema('AdminUserPage', 'users', userSummarySchema);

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
  limit: limitQuery('Sessions'),
  cursor: cursorQuery(),
});
