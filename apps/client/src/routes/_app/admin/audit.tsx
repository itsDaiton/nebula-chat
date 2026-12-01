import { createFileRoute } from '@tanstack/react-router';
import { AuditLogPage } from '@/modules/admin/components/AuditLogPage';
import { auditSearchSchema } from '@/modules/admin/utils/auditSearch';

export const Route = createFileRoute('/_app/admin/audit')({
  validateSearch: auditSearchSchema,
  component: AuditLogPage,
});
