import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AdminSessionListItem } from '@/libs/api/generated/model/adminSessionListItem';
import { DEFAULT_SESSION_ORDER } from '@/modules/admin/sessions/utils/sessionQueryOptions';
import { AdminOwnerLink } from '@/modules/admin/shared/components/AdminOwnerLink';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { COUNT_CELL, MONO_CELL, RIGHT_HEADER } from '@/modules/admin/shared/utils/tableCells';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { SessionsSearch } from '@/modules/admin/sessions/types/types';
import { resources } from '@/resources';

const { columns: text, yes, no } = resources.admin.sessions;
const column = createColumnHelper<AdminTableFeatures, AdminSessionListItem>();
const route = getRouteApi('/_app/admin/sessions');

export const sessionColumns = column.columns([
  column.accessor('title', {
    header: text.title,
    cell: (info) => (
      <span className="block max-w-[260px] truncate text-foreground">{info.getValue()}</span>
    ),
  }),
  column.accessor('owner', {
    header: text.owner,
    cell: (info) => <AdminOwnerLink owner={info.getValue()} />,
  }),
  column.accessor('model', {
    header: text.model,
    cell: (info) => <span className={MONO_CELL}>{info.getValue()}</span>,
  }),
  column.accessor('messageCount', {
    header: () => <span className={RIGHT_HEADER}>{text.messages}</span>,
    cell: (info) => <span className={COUNT_CELL}>{info.getValue()}</span>,
  }),
  column.accessor('updatedAt', {
    id: 'lastActivity',
    header: () => (
      <AdminSortHeader
        route={adminRoute<SessionsSearch>(route)}
        defaults={{ dir: DEFAULT_SESSION_ORDER }}
        label={text.lastActivity}
      />
    ),
    cell: (info) => (
      <span className={MONO_CELL}>
        <AdminLastActive at={info.getValue()} />
      </span>
    ),
  }),
  column.accessor('archived', {
    header: text.archived,
    cell: (info) => <span className={MONO_CELL}>{info.getValue() ? yes : no}</span>,
  }),
]);
