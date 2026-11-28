import type { z } from 'zod';
import type {
  USER_STATUSES,
  listUserSessionsQuerySchema,
  listUsersQuerySchema,
  userIdParamsSchema,
} from '@server/modules/admin/users/users.validation';

export type UserStatus = (typeof USER_STATUSES)[number];

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export type UserFilters = Pick<
  ListUsersQuery,
  'search' | 'status' | 'role' | 'banned' | 'sortBy' | 'order'
>;

export type UserIdParams = z.infer<typeof userIdParamsSchema>;

export type ListUserSessionsQuery = z.infer<typeof listUserSessionsQuerySchema>;
