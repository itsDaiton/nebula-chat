import { getListUsersQueryOptions } from '@/libs/api/generated/admin/admin';
import type { AdminUserPage } from '@/libs/api/generated/model/adminUserPage';
import type { AdminUserSummary } from '@/libs/api/generated/model/adminUserSummary';
import type { AdminPage } from '@/modules/admin/shared/types/types';
import { pagedQueryOptions } from '@/modules/admin/shared/utils/pagedQueryOptions';
import { paginationConfig } from '@/shared/config/paginationConfig';
import type { UsersSearch } from '@/modules/admin/users/types/types';

export const DEFAULT_USER_SORT = 'lastActiveAt';
export const DEFAULT_USER_ORDER = 'desc';

// `selected` is left out, so opening a User never refetches the table.
export const userQueryOptions = ({ q, status, sort, dir, cursor }: UsersSearch) =>
  pagedQueryOptions(
    getListUsersQueryOptions({
      limit: paginationConfig.adminPageSize,
      search: q,
      // Without a status the API lists every User but Guests.
      status: status?.length ? status : undefined,
      sortBy: sort ?? DEFAULT_USER_SORT,
      order: dir ?? DEFAULT_USER_ORDER,
      cursor,
    }),
    ({ users, nextCursor }: AdminUserPage): AdminPage<AdminUserSummary> => ({
      rows: users,
      nextCursor,
    }),
  );
