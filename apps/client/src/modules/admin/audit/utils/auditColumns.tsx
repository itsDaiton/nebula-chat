import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AdminSortHeader } from '@/modules/admin/shared/components/AdminSortHeader';
import { DEFAULT_AUDIT_ORDER } from '@/modules/admin/audit/utils/auditQueryOptions';
import { MONO_CELL } from '@/modules/admin/shared/utils/tableCells';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatTimestamp } from '@/shared/utils/format/date';
import { adminRoute } from '@/modules/admin/shared/utils/adminRoute';
import type { AuditSearch } from '@/modules/admin/audit/types/types';
import { resources } from '@/resources';

const { columns: text } = resources.admin.audit;
const route = getRouteApi('/_app/admin/audit');
const column = createColumnHelper<AdminTableFeatures, AuditEntry>();

export const auditColumns = column.columns([
  column.accessor('createdAt', {
    id: 'time',
    header: () => (
      <AdminSortHeader
        route={adminRoute<AuditSearch>(route)}
        defaults={{ dir: DEFAULT_AUDIT_ORDER }}
        label={text.time}
      />
    ),
    cell: (info) => <span className={MONO_CELL}>{formatTimestamp(info.getValue())}</span>,
  }),
  column.display({
    id: 'actor',
    header: text.actor,
    cell: ({ row }) => <AdminActorCell entry={row.original} />,
  }),
  column.accessor('action', {
    header: text.action,
    cell: (info) => <span className={MONO_CELL}>{info.getValue()}</span>,
  }),
  column.display({
    id: 'target',
    header: text.target,
    cell: ({ row }) => (
      <span>
        <span className="text-muted-foreground">{row.original.targetType} </span>
        <span className={MONO_CELL}>{row.original.targetLabel ?? row.original.targetId}</span>
      </span>
    ),
  }),
]);
