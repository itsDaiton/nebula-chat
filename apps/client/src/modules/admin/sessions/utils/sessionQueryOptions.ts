import { getListAllSessionsQueryOptions } from '@/libs/api/generated/admin/admin';
import type { AdminSessionListItem } from '@/libs/api/generated/model/adminSessionListItem';
import type { AdminSessionListPage } from '@/libs/api/generated/model/adminSessionListPage';
import type { AdminPage } from '@/modules/admin/shared/types/types';
import { pagedQueryOptions } from '@/modules/admin/shared/utils/pagedQueryOptions';
import { paginationConfig } from '@/shared/config/paginationConfig';
import type { SessionsSearch } from '@/modules/admin/sessions/types/types';

export const DEFAULT_SESSION_ORDER = 'desc';

export const sessionQueryOptions = ({ q, user, model, archived, dir, cursor }: SessionsSearch) =>
  pagedQueryOptions(
    getListAllSessionsQueryOptions({
      limit: paginationConfig.adminPageSize,
      search: q,
      userId: user,
      model,
      archived,
      order: dir ?? DEFAULT_SESSION_ORDER,
      cursor,
    }),
    ({ sessions, nextCursor }: AdminSessionListPage): AdminPage<AdminSessionListItem> => ({
      rows: sessions,
      nextCursor,
    }),
  );
