import { createFileRoute } from '@tanstack/react-router';
import { AuditPage } from '@/modules/admin/audit/AuditPage';
import { auditSearchSchema } from '@/modules/admin/audit/utils/auditSearch';
import { openPanelOnEnter } from '@/routing/openPanelOnEnter';

export const Route = createFileRoute('/_app/admin/audit')({
  validateSearch: auditSearchSchema,
  onEnter: openPanelOnEnter('selected'),
  component: AuditPage,
});
