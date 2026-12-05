import { createColumnHelper } from '@tanstack/react-table';
import type { AdminUserSummary } from '@/libs/api/generated/model/adminUserSummary';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import { UserSortHeader } from '@/modules/admin/users/components/UserSortHeader';
import { UserStatusBadge } from '@/modules/admin/users/components/UserStatusBadge';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatDay } from '@/shared/utils/format/date';
import { resources } from '@/resources';

const { columns: text } = resources.admin.users;
const column = createColumnHelper<AdminTableFeatures, AdminUserSummary>();
const mono = 'font-mono text-[11.5px]';
const count = `block text-right tabular-nums ${mono}`;

export const userColumns = column.columns([
  column.accessor('name', {
    header: text.name,
    cell: (info) => <span className="text-foreground">{info.getValue()}</span>,
  }),
  column.accessor('email', {
    header: text.email,
    cell: (info) => <span className={mono}>{info.getValue()}</span>,
  }),
  column.accessor('status', {
    header: text.status,
    cell: (info) => <UserStatusBadge status={info.getValue()} />,
  }),
  column.accessor('createdAt', {
    header: () => <UserSortHeader column="createdAt" label={text.created} />,
    cell: (info) => <span className={mono}>{formatDay(info.getValue())}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActive',
    header: () => <UserSortHeader column="lastActiveAt" label={text.lastActive} />,
    cell: (info) => (
      <span className={mono}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('sessionsCount', {
    // The API has no order by Sessions, so this column is a plain label.
    header: () => <span className="block text-right">{text.sessions}</span>,
    cell: (info) => <span className={count}>{info.getValue()}</span>,
  }),
  column.accessor('messagesSent', {
    header: () => <UserSortHeader column="messagesSent" label={text.messages} alignRight />,
    cell: (info) => <span className={count}>{info.getValue()}</span>,
  }),
]);
