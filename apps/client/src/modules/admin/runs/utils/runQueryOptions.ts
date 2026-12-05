import { getListAllRunsQueryOptions } from '@/libs/api/generated/admin/admin';
import type { AdminRunListItem } from '@/libs/api/generated/model/adminRunListItem';
import type { AdminRunListPage } from '@/libs/api/generated/model/adminRunListPage';
import type { AdminPage } from '@/modules/admin/shared/types/types';
import { pagedQueryOptions } from '@/modules/admin/shared/utils/pagedQueryOptions';
import { paginationConfig } from '@/shared/config/paginationConfig';
import type { RunsSearch } from '@/modules/admin/runs/types/types';
import { startOfDay, startOfNextDay } from '@/shared/utils/dayKey';

export const DEFAULT_RUN_SORT = 'startedAt';
export const DEFAULT_RUN_ORDER = 'desc';

// `selected` is left out, so opening a Run never refetches the table.
export const runQueryOptions = ({ status, user, from, to, sort, dir, cursor }: RunsSearch) =>
  pagedQueryOptions(
    getListAllRunsQueryOptions({
      limit: paginationConfig.adminPageSize,
      status: status?.length ? status : undefined,
      userId: user,
      from: from ? startOfDay(from) : undefined,
      // `to` is exclusive on the API, so the last chosen day is included.
      to: to ? startOfNextDay(to) : undefined,
      sortBy: sort ?? DEFAULT_RUN_SORT,
      order: dir ?? DEFAULT_RUN_ORDER,
      cursor,
    }),
    ({ runs, nextCursor }: AdminRunListPage): AdminPage<AdminRunListItem> => ({
      rows: runs,
      nextCursor,
    }),
  );
