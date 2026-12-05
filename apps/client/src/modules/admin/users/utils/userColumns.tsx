import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminUserSummary } from '@/libs/api/generated/model/adminUserSummary';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import {
  DEFAULT_USER_ORDER,
  DEFAULT_USER_SORT,
} from '@/modules/admin/users/utils/userQueryOptions';
import { COUNT_CELL, MONO_CELL, RIGHT_HEADER } from '@/modules/admin/shared/utils/tableCells';
import type { ListUsersSortBy } from '@/libs/api/generated/model/listUsersSortBy';
import { UserStatusBadge } from '@/modules/admin/users/components/UserStatusBadge';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatDay } from '@/shared/utils/format/date';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { UsersSearch } from '@/modules/admin/users/types/types';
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
    header: text.name,
    cell: (info) => <span className="text-foreground">{info.getValue()}</span>,
  }),
  column.accessor('email', {
    header: text.email,
    cell: (info) => <span className={MONO_CELL}>{info.getValue()}</span>,
  }),
  column.accessor('status', {
    header: text.status,
    cell: (info) => <UserStatusBadge status={info.getValue()} />,
  }),
  column.accessor('createdAt', {
    header: () => sortHeader('createdAt', text.created),
    cell: (info) => <span className={MONO_CELL}>{formatDay(info.getValue())}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActive',
    header: () => sortHeader('lastActiveAt', text.lastActive),
    cell: (info) => (
      <span className={MONO_CELL}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('sessionsCount', {
    // The API has no order by Sessions, so this column is a plain label.
    header: () => <span className={RIGHT_HEADER}>{text.sessions}</span>,
    cell: (info) => <span className={COUNT_CELL}>{info.getValue()}</span>,
  }),
  column.accessor('messagesSent', {
    header: () => sortHeader('messagesSent', text.messages, true),
    cell: (info) => <span className={COUNT_CELL}>{info.getValue()}</span>,
  }),
]);
