import { createFileRoute } from '@tanstack/react-router';
import { SessionsPage } from '@/modules/admin/sessions/SessionsPage';
import { sessionsSearchSchema } from '@/modules/admin/sessions/utils/search';

export const Route = createFileRoute('/_app/admin/sessions')({
  validateSearch: sessionsSearchSchema,
  component: SessionsPage,
});
