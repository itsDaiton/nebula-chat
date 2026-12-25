import { Link, getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminRunListItem } from '@/libs/api/generated/model/adminRunListItem';
import { AdminOwnerLink } from '@/modules/admin/shared/components/AdminOwnerLink';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_RUN_ORDER, DEFAULT_RUN_SORT } from '@/modules/admin/runs/utils/runQueryOptions';
import { LINK_CELL, RIGHT_CELL } from '@/modules/admin/shared/utils/tableCells';
import type { ListAllRunsSortBy } from '@/libs/api/generated/model/listAllRunsSortBy';
import { RunTokens } from '@/modules/admin/runs/components/RunTokens';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { RunStatusBadge } from '@/modules/runs/components/RunStatusBadge';
import { DASH } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatDateTime } from '@/shared/utils/format/date';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { RunsSearch } from '@/modules/admin/runs/types/types';
import { formatCount } from '@/shared/utils/format/number';
import { resources } from '@/resources';

const { columns: text } = resources.admin.runs;
const column = createColumnHelper<AdminTableFeatures, AdminRunListItem>();

const sortHeader = (sortBy: ListAllRunsSortBy, label: string, alignRight?: boolean) => (
  <AdminSortHeader
    route={adminRoute<RunsSearch>(route)}
    defaults={{ sort: DEFAULT_RUN_SORT, dir: DEFAULT_RUN_ORDER }}
    column={sortBy}
    label={label}
    alignRight={alignRight}
  />
);
const route = getRouteApi('/_app/admin/runs');
const link = 'rounded-sm hover:text-foreground hover:underline';

export const runColumns = column.columns([
  column.accessor('status', {
    header: text.status,
    cell: (info) => <RunStatusBadge status={info.getValue()} withDot />,
  }),
  column.accessor('owner', {
    meta: { priority: 'medium', share: 'w-[14%] @max-[50rem]/table:w-[17%]' },
    header: text.owner,
    cell: (info) => (
      <AdminOwnerLink owner={info.getValue()} className={`${LINK_CELL} text-foreground`} />
    ),
  }),
  column.accessor('session', {
    meta: { share: 'w-[18%] @max-[40rem]/table:w-[42%]' },
    header: text.session,
    cell: (info) => (
      <Link
        to="/admin/sessions/$sessionId"
        params={{ sessionId: info.getValue().id }}
        onClick={(event) => event.stopPropagation()}
        className={`${LINK_CELL} ${link}`}
      >
        {info.getValue().title}
      </Link>
    ),
  }),
  column.accessor('startedAt', {
    header: () => sortHeader('startedAt', text.started),
    cell: (info) => formatDateTime(info.getValue()),
  }),
  column.accessor('durationMs', {
    meta: { priority: 'low' },
    header: () => sortHeader('duration', text.duration, true),
    cell: (info) => {
      const ms = info.getValue();
      return <span className={RIGHT_CELL}>{ms === null ? DASH : formatDuration(ms)}</span>;
    },
  }),
  column.accessor('stepCount', {
    meta: { priority: 'low' },
    header: () => <span className={RIGHT_CELL}>{text.steps}</span>,
    cell: (info) => <span className={RIGHT_CELL}>{formatCount(info.getValue())}</span>,
  }),
  column.accessor('tokensUsed', {
    meta: { priority: 'medium' },
    header: () => sortHeader('tokens', text.tokens, true),
    cell: (info) => <RunTokens used={info.getValue()} budget={info.row.original.tokenBudget} />,
  }),
  column.accessor('costUsd', {
    meta: { priority: 'medium' },
    header: () => sortHeader('cost', text.cost, true),
    cell: (info) => {
      const usd = info.getValue();
      return <span className={RIGHT_CELL}>{usd === null ? DASH : formatUsd(usd)}</span>;
    },
  }),
]);
