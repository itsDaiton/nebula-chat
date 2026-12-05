import { getRouteApi, Link } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminRunListItem } from '@/libs/api/generated/model/adminRunListItem';
import type { ListAllRunsSortBy } from '@/libs/api/generated/model/listAllRunsSortBy';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import type { AdminSortHeaderProps, AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { DEFAULT_RUN_ORDER, DEFAULT_RUN_SORT } from '@/modules/admin/runs/utils/runQueryOptions';
import { RunTokens } from '@/modules/admin/runs/components/RunTokens';
import { RunStatusBadge } from '@/modules/inspector/components/RunStatusBadge';
import { DASH } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatDateTime } from '@/shared/utils/format/date';
import { resources } from '@/resources';

const sort: Pick<
  AdminSortHeaderProps<ListAllRunsSortBy>,
  'route' | 'defaultColumn' | 'defaultOrder'
> = {
  route: getRouteApi('/_app/admin/runs'),
  defaultColumn: DEFAULT_RUN_SORT,
  defaultOrder: DEFAULT_RUN_ORDER,
};

const { columns: text } = resources.admin.runs;
const column = createColumnHelper<AdminTableFeatures, AdminRunListItem>();
const mono = 'font-mono text-[11.5px]';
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
      <Link
        to="/admin/users"
        search={{ selected: info.getValue().id }}
        // The row opens the Run; the owner's name opens the owner.
        onClick={(event) => event.stopPropagation()}
        className={`block max-w-[120px] truncate ${link}`}
      >
        {info.getValue().name}
      </Link>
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
    header: () => <AdminSortHeader {...sort} column="startedAt" label={text.started} />,
    cell: (info) => <span className={mono}>{formatDateTime(info.getValue())}</span>,
  }),
  column.accessor('durationMs', {
    header: () => <AdminSortHeader {...sort} column="duration" label={text.duration} alignRight />,
    cell: (info) => {
      const ms = info.getValue();
      return (
        <span className={`block text-right tabular-nums ${mono}`}>
          {ms === null ? DASH : formatDuration(ms)}
        </span>
      );
    },
  }),
  column.accessor('stepCount', {
    header: () => <span className="block text-right">{text.steps}</span>,
    cell: (info) => (
      <span className={`block text-right tabular-nums ${mono}`}>{info.getValue()}</span>
    ),
  }),
  column.accessor('tokensUsed', {
    header: () => <AdminSortHeader {...sort} column="tokens" label={text.tokens} alignRight />,
    cell: (info) => (
      <span className={`block ${mono}`}>
        <RunTokens used={info.getValue()} budget={info.row.original.tokenBudget} />
      </span>
    ),
  }),
  column.accessor('costUsd', {
    header: () => <AdminSortHeader {...sort} column="cost" label={text.cost} alignRight />,
    cell: (info) => {
      const usd = info.getValue();
      return (
        <span className={`block text-right tabular-nums ${mono}`}>
          {usd === null ? DASH : formatUsd(usd)}
        </span>
      );
    },
  }),
]);
