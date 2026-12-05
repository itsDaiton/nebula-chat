import type { AuditEntry } from '@/libs/api/generated/model/auditEntry';
import type { z } from 'zod';
import type { auditSearchSchema } from '@/modules/admin/audit/utils/auditSearch';

export type AuditDetailPanelProps = { onClose: () => void };

export type AuditDetailProps = { entry: AuditEntry };

/** What the Audit log's URL holds: its filters, the page cursor and the open entry. */
export type AuditSearch = z.infer<typeof auditSearchSchema>;

export type AuditFiltersProps = {
  search: AuditSearch;
  onChange: (patch: Partial<AuditSearch>) => void;
};

export type AuditTargetFilterProps = {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
};
