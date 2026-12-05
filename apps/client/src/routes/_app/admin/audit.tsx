import { createFileRoute } from '@tanstack/react-router';
import { AuditPage } from '@/modules/admin/audit/AuditPage';
import { auditSearchSchema } from '@/modules/admin/audit/utils/auditSearch';

export const Route = createFileRoute('/_app/admin/audit')({
  validateSearch: auditSearchSchema,
  component: AuditPage,
});
