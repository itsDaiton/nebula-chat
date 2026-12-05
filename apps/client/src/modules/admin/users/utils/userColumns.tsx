import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminUserSummary } from '@/libs/api/generated/model/adminUserSummary';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { ListUsersSortBy } from '@/libs/api/generated/model/listUsersSortBy';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import type { AdminSortHeaderProps, AdminTableFeatures } from '@/modules/admin/shared/types/types';
import {
  DEFAULT_USER_ORDER,
  DEFAULT_USER_SORT,
} from '@/modules/admin/users/utils/userQueryOptions';
import { UserStatusBadge } from '@/modules/admin/users/components/UserStatusBadge';
import { formatDay } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { ADMIN_CELL } from '@/modules/admin/shared/utils/adminCell';

const sort: Pick<
  AdminSortHeaderProps<ListUsersSortBy>,
  'route' | 'defaultColumn' | 'defaultOrder'
> = {
  route: getRouteApi('/_app/admin/users'),
  defaultColumn: DEFAULT_USER_SORT,
  defaultOrder: DEFAULT_USER_ORDER,
};

const { columns: text } = resources.admin.users;
const column = createColumnHelper<AdminTableFeatures, AdminUserSummary>();

export const userColumns = column.columns([
  column.accessor('name', {
    header: text.name,
    cell: (info) => <span className="text-foreground">{info.getValue()}</span>,
  }),
  column.accessor('email', {
    header: text.email,
    cell: (info) => <span className={ADMIN_CELL.mono}>{info.getValue()}</span>,
  }),
  column.accessor('status', {
    header: text.status,
    cell: (info) => <UserStatusBadge status={info.getValue()} />,
  }),
  column.accessor('createdAt', {
    header: () => <AdminSortHeader {...sort} column="createdAt" label={text.created} />,
    cell: (info) => <span className={ADMIN_CELL.mono}>{formatDay(info.getValue())}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActive',
    header: () => <AdminSortHeader {...sort} column="lastActiveAt" label={text.lastActive} />,
    cell: (info) => (
      <span className={ADMIN_CELL.mono}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('sessionsCount', {
    // The API has no order by Sessions, so this column is a plain label.
    header: () => <span className="block text-right">{text.sessions}</span>,
    cell: (info) => <span className={ADMIN_CELL.number}>{info.getValue()}</span>,
  }),
  column.accessor('messagesSent', {
    header: () => (
      <AdminSortHeader {...sort} column="messagesSent" label={text.messages} alignRight />
    ),
    cell: (info) => <span className={ADMIN_CELL.number}>{info.getValue()}</span>,
  }),
]);
