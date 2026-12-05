import { getRouteApi, Link } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminSessionListItem } from '@/libs/api/generated/model/adminSessionListItem';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_SESSION_ORDER } from '@/modules/admin/sessions/utils/sessionQueryOptions';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';

const sort = {
  route: getRouteApi('/_app/admin/sessions'),
  defaultOrder: DEFAULT_SESSION_ORDER,
} as const;

const { columns: text, yes, no } = resources.admin.sessions;
const column = createColumnHelper<AdminTableFeatures, AdminSessionListItem>();
const mono = 'font-mono text-[11.5px]';

export const sessionColumns = column.columns([
  column.accessor('title', {
    header: text.title,
    cell: (info) => (
      <span className="block max-w-[260px] truncate text-foreground">{info.getValue()}</span>
    ),
  }),
  column.accessor('owner', {
    header: text.owner,
    cell: (info) => (
      <Link
        to="/admin/users"
        search={{ selected: info.getValue().id }}
        // The row opens the transcript; the owner's name opens the owner.
        onClick={(event) => event.stopPropagation()}
        className="rounded-sm hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {info.getValue().name}
      </Link>
    ),
  }),
  column.accessor('model', {
    header: text.model,
    cell: (info) => <span className={mono}>{info.getValue()}</span>,
  }),
  column.accessor('messageCount', {
    header: () => <span className="block text-right">{text.messages}</span>,
    cell: (info) => (
      <span className={`block text-right tabular-nums ${mono}`}>{info.getValue()}</span>
    ),
  }),
  column.accessor('updatedAt', {
    id: 'lastActivity',
    header: () => <AdminSortHeader {...sort} label={text.lastActivity} />,
    cell: (info) => (
      <span className={mono}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('archived', {
    header: text.archived,
    cell: (info) => <span className={mono}>{info.getValue() ? yes : no}</span>,
  }),
]);
