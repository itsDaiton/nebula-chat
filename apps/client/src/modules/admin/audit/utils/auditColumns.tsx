import { createColumnHelper } from '@tanstack/react-table';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import { AdminActorCell } from '@/modules/admin/shared/components/AdminActorCell';
import { AuditSortHeader } from '@/modules/admin/audit/components/AuditSortHeader';
import type { AdminTableFeatures } from '@/modules/admin/shared/types/types';
import { formatTimestamp } from '@/shared/utils/format/date';
import { resources } from '@/resources';

const { columns: text } = resources.admin.audit;
const column = createColumnHelper<AdminTableFeatures, AuditEntry>();

export const auditColumns = column.columns([
  column.accessor('createdAt', {
    id: 'time',
    header: () => <AuditSortHeader />,
    cell: (info) => (
      <span className="font-mono text-[11.5px]">{formatTimestamp(info.getValue())}</span>
    ),
  }),
  column.display({
    id: 'actor',
    header: text.actor,
    cell: ({ row }) => <AdminActorCell entry={row.original} />,
  }),
  column.accessor('action', {
    header: text.action,
    cell: (info) => <span className="font-mono text-[11.5px]">{info.getValue()}</span>,
  }),
  column.display({
    id: 'target',
    header: text.target,
    cell: ({ row }) => (
      <span>
        <span className="text-muted-foreground">{row.original.targetType} </span>
        <span className="font-mono text-[11.5px]">
          {row.original.targetLabel ?? row.original.targetId}
        </span>
      </span>
    ),
  }),
]);
