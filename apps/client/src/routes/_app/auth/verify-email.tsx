import { createFileRoute } from '@tanstack/react-router';
import { VerifyEmailPage } from '@/modules/auth/VerifyEmailPage';
import { verifyEmailSearchSchema } from '@/modules/auth/utils/search';

export const Route = createFileRoute('/_app/auth/verify-email')({
  validateSearch: verifyEmailSearchSchema,
  component: VerifyEmailPage,
});
