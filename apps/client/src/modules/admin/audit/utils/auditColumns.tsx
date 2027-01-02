import { getRouteApi } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import { ActorCell } from '@/modules/admin/shared/components/table/ActorCell';
import { TargetCell } from '@/modules/admin/shared/components/table/TargetCell';
import { SortHeader } from '@/modules/admin/shared/components/table/SortHeader';
import { DEFAULT_AUDIT_ORDER } from '@/modules/admin/audit/utils/auditQueryOptions';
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
      <SortHeader
        route={adminRoute<AuditSearch>(route)}
        defaults={{ dir: DEFAULT_AUDIT_ORDER }}
        label={text.time}
      />
    ),
    cell: (info) => formatTimestamp(info.getValue()),
  }),
  column.display({
    id: 'actor',
    meta: { priority: 'medium', share: 'w-[22%]' },
    header: text.actor,
    cell: ({ row }) => (
      <span className="block">
        <ActorCell entry={row.original} />
      </span>
    ),
  }),
  column.accessor('action', {
    header: text.action,
    cell: (info) => info.getValue(),
  }),
  column.display({
    id: 'target',
    meta: { share: 'w-[36%]' },
    header: text.target,
    cell: ({ row }) => (
      <span className="block truncate">
        <TargetCell entry={row.original} />
      </span>
    ),
  }),
]);
