import { Link, getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminRunListItem } from '@/libs/api/generated/model/adminRunListItem';
import { AdminOwnerLink } from '@/modules/admin/shared/components/AdminOwnerLink';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_RUN_ORDER, DEFAULT_RUN_SORT } from '@/modules/admin/runs/utils/runQueryOptions';
import { COUNT_CELL, MONO_CELL, RIGHT_HEADER } from '@/modules/admin/shared/utils/tableCells';
import type { ListAllRunsSortBy } from '@/libs/api/generated/model/listAllRunsSortBy';
import { RunTokens } from '@/modules/admin/runs/components/RunTokens';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { RunStatusBadge } from '@/modules/inspector/components/RunStatusBadge';
import { DASH } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatDateTime } from '@/shared/utils/format/date';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { RunsSearch } from '@/modules/admin/runs/types/types';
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
const link =
  'rounded-sm hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none';

// Sub-cent costs matter on a Run, so three decimals rather than the usage page's two.

export const runColumns = column.columns([
  column.accessor('status', {
    header: text.status,
    cell: (info) => <RunStatusBadge status={info.getValue()} withDot />,
  }),
  column.accessor('owner', {
    header: text.owner,
    cell: (info) => (
      <AdminOwnerLink owner={info.getValue()} className={`block max-w-[120px] truncate`} />
    ),
  }),
  column.accessor('session', {
    header: text.session,
    cell: (info) => (
      <Link
        to="/admin/sessions/$sessionId"
        params={{ sessionId: info.getValue().id }}
        onClick={(event) => event.stopPropagation()}
        className={`block max-w-[130px] truncate ${link}`}
      >
        {info.getValue().title}
      </Link>
    ),
  }),
  column.accessor('startedAt', {
    header: () => sortHeader('startedAt', text.started),
    cell: (info) => <span className={MONO_CELL}>{formatDateTime(info.getValue())}</span>,
  }),
  column.accessor('durationMs', {
    header: () => sortHeader('duration', text.duration, true),
    cell: (info) => {
      const ms = info.getValue();
      return <span className={COUNT_CELL}>{ms === null ? DASH : formatDuration(ms)}</span>;
    },
  }),
  column.accessor('stepCount', {
    header: () => <span className={RIGHT_HEADER}>{text.steps}</span>,
    cell: (info) => <span className={COUNT_CELL}>{info.getValue()}</span>,
  }),
  column.accessor('tokensUsed', {
    header: () => sortHeader('tokens', text.tokens, true),
    cell: (info) => (
      <span className={`block ${MONO_CELL}`}>
        <RunTokens used={info.getValue()} budget={info.row.original.tokenBudget} />
      </span>
    ),
  }),
  column.accessor('costUsd', {
    header: () => sortHeader('cost', text.cost, true),
    cell: (info) => {
      const usd = info.getValue();
      return <span className={COUNT_CELL}>{usd === null ? DASH : formatUsd(usd)}</span>;
    },
  }),
]);
