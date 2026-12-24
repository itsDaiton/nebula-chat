import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminUserSummary } from '@/libs/api/generated/model/adminUserSummary';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import {
  DEFAULT_USER_ORDER,
  DEFAULT_USER_SORT,
} from '@/modules/admin/users/utils/userQueryOptions';
import { RIGHT_CELL } from '@/modules/admin/shared/utils/tableCells';
import type { ListUsersSortBy } from '@/libs/api/generated/model/listUsersSortBy';
import { UserStatusBadge } from '@/modules/admin/users/components/UserStatusBadge';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatDay } from '@/shared/utils/format/date';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { UsersSearch } from '@/modules/admin/users/types/types';
import { formatCount } from '@/shared/utils/format/number';
import { resources } from '@/resources';

const { columns: text } = resources.admin.users;
const column = createColumnHelper<AdminTableFeatures, AdminUserSummary>();

const sortHeader = (sortBy: ListUsersSortBy, label: string, alignRight?: boolean) => (
  <AdminSortHeader
    route={adminRoute<UsersSearch>(route)}
    defaults={{ sort: DEFAULT_USER_SORT, dir: DEFAULT_USER_ORDER }}
    column={sortBy}
    label={label}
    alignRight={alignRight}
  />
);
const route = getRouteApi('/_app/admin/users');

export const userColumns = column.columns([
  column.accessor('name', {
    meta: { share: 'w-[19%]' },
    header: text.name,
    cell: (info) => <span className="block truncate text-foreground">{info.getValue()}</span>,
  }),
  column.accessor('email', {
    meta: { share: 'w-[25%]' },
    header: text.email,
    cell: (info) => <span className="block truncate">{info.getValue()}</span>,
  }),
  column.accessor('status', {
    header: text.status,
    cell: (info) => <UserStatusBadge status={info.getValue()} />,
  }),
  column.accessor('createdAt', {
    meta: { priority: 'low' },
    header: () => sortHeader('createdAt', text.created),
    cell: (info) => formatDay(info.getValue()),
  }),
  column.accessor('updatedAt', {
    id: 'lastActive',
    header: () => sortHeader('lastActiveAt', text.lastActive),
    cell: (info) => <AdminLastActive at={info.getValue()} />,
  }),
  column.accessor('sessionsCount', {
    meta: { priority: 'low' },
    // The API has no order by Sessions, so this column is a plain label.
    header: () => <span className={RIGHT_CELL}>{text.sessions}</span>,
    cell: (info) => <span className={RIGHT_CELL}>{formatCount(info.getValue())}</span>,
  }),
  column.accessor('messagesSent', {
    header: () => sortHeader('messagesSent', text.messages, true),
    cell: (info) => <span className={RIGHT_CELL}>{formatCount(info.getValue())}</span>,
  }),
]);
