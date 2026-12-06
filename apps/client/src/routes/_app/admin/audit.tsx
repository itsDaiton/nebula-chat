import { createFileRoute } from '@tanstack/react-router';
import { AuditPage } from '@/modules/admin/audit/AuditPage';
import { auditSearchSchema } from '@/modules/admin/audit/utils/auditSearch';
import { usePanelStore } from '@/shared/stores/usePanelStore';

export const Route = createFileRoute('/_app/admin/audit')({
  validateSearch: auditSearchSchema,
  // A link that names an entry opens it even if the panel was left closed.
  onEnter: ({ search }) => {
    if (search.selected) usePanelStore.getState().openRight();
  },
  component: AuditPage,
});
