import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_AUDIT_ORDER } from '@/modules/admin/audit/utils/auditQueryOptions';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatTimestamp } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { ADMIN_CELL } from '@/modules/admin/shared/utils/adminCell';

const sort = {
  route: getRouteApi('/_app/admin/audit'),
  defaultOrder: DEFAULT_AUDIT_ORDER,
} as const;

const { columns: text } = resources.admin.audit;
const column = createColumnHelper<AdminTableFeatures, AuditEntry>();

export const auditColumns = column.columns([
  column.accessor('createdAt', {
    id: 'time',
    header: () => <AdminSortHeader {...sort} label={text.time} />,
    cell: (info) => <span className={ADMIN_CELL.mono}>{formatTimestamp(info.getValue())}</span>,
  }),
  column.display({
    id: 'actor',
    header: text.actor,
    cell: ({ row }) => <AdminActorCell entry={row.original} />,
  }),
  column.accessor('action', {
    header: text.action,
    cell: (info) => <span className={ADMIN_CELL.mono}>{info.getValue()}</span>,
  }),
  column.display({
    id: 'target',
    header: text.target,
    cell: ({ row }) => (
      <span>
        <span className="text-muted-foreground">{row.original.targetType} </span>
        <span className={ADMIN_CELL.mono}>{row.original.targetLabel ?? row.original.targetId}</span>
      </span>
    ),
  }),
]);
