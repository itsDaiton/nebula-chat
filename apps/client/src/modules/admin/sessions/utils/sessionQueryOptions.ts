import { getListAllSessionsQueryOptions } from '@/libs/api/generated/admin/admin';
import type { AdminSessionListPage } from '@/libs/api/generated/model/adminSessionListPage';
import { pagedQuery } from '@/modules/admin/shared/utils/pagedQuery';
import type { SessionsSearch } from '@/modules/admin/sessions/types/types';
import { paginationConfig } from '@/shared/config/paginationConfig';

export const DEFAULT_SESSION_ORDER = 'desc';

export const sessionQueryOptions = ({ q, user, model, archived, dir, cursor }: SessionsSearch) =>
  pagedQuery(
    getListAllSessionsQueryOptions({
      limit: paginationConfig.adminPageSize,
      search: q,
      userId: user,
      model,
      archived,
      order: dir ?? DEFAULT_SESSION_ORDER,
      cursor,
    }),
    ({ sessions, nextCursor }: AdminSessionListPage) => ({ rows: sessions, nextCursor }),
  );
