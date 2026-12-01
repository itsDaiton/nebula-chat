import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/modules/auth/AuthPage';
import { authSearchSchema } from '@/modules/auth/utils/authSearch';

export const Route = createFileRoute('/_app/auth/')({
  validateSearch: authSearchSchema,
  component: AuthPage,
});
