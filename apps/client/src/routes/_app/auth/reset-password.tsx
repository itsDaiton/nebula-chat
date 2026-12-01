import { createFileRoute } from '@tanstack/react-router';
import { ResetPasswordPage } from '@/modules/auth/ResetPasswordPage';
import { resetPasswordSearchSchema } from '@/modules/auth/utils/authSearch';

export const Route = createFileRoute('/_app/auth/reset-password')({
  validateSearch: resetPasswordSearchSchema,
  component: ResetPasswordPage,
});
