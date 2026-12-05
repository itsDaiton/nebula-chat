import { createFileRoute } from '@tanstack/react-router';
import { SessionsPage } from '@/modules/admin/sessions/SessionsPage';
import { sessionsSearchSchema } from '@/modules/admin/sessions/utils/sessionsSearch';

export const Route = createFileRoute('/_app/admin/sessions')({
  validateSearch: sessionsSearchSchema,
  component: SessionsPage,
});
