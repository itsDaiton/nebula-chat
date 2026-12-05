import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminSessionListItem } from '@/libs/api/generated/model/adminSessionListItem';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_SESSION_ORDER } from '@/modules/admin/sessions/utils/sessionQueryOptions';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { ADMIN_CELL } from '@/modules/admin/shared/utils/adminCell';
import { AdminOwnerLink } from '@/modules/admin/shared/components/AdminOwnerLink';

const sort = {
  route: getRouteApi('/_app/admin/sessions'),
  defaultOrder: DEFAULT_SESSION_ORDER,
} as const;

const { columns: text, yes, no } = resources.admin.sessions;
const column = createColumnHelper<AdminTableFeatures, AdminSessionListItem>();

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
      // The row opens the transcript; the owner's name opens the owner.
      <AdminOwnerLink owner={info.getValue()} />
    ),
  }),
  column.accessor('model', {
    header: text.model,
    cell: (info) => <span className={ADMIN_CELL.mono}>{info.getValue()}</span>,
  }),
  column.accessor('messageCount', {
    header: () => <span className="block text-right">{text.messages}</span>,
    cell: (info) => <span className={ADMIN_CELL.number}>{info.getValue()}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActivity',
    header: () => <AdminSortHeader {...sort} label={text.lastActivity} />,
    cell: (info) => (
      <span className={ADMIN_CELL.mono}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('archived', {
    header: text.archived,
    cell: (info) => <span className={ADMIN_CELL.mono}>{info.getValue() ? yes : no}</span>,
  }),
]);
