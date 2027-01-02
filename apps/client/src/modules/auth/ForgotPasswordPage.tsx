import { AuthForm } from '@/modules/auth/components/form/AuthForm';
import { AuthLayout } from '@/modules/auth/components/page/AuthLayout';
import { BackLink } from '@/modules/auth/components/page/BackLink';
import { FORGOT_PASSWORD_FORM } from '@/modules/auth/utils/authForms';

/** /auth/forgot-password — emails a reset link, never revealing whether the account exists. */
export const ForgotPasswordPage = () => (
  <AuthLayout>
    <AuthForm config={FORGOT_PASSWORD_FORM} />
    <BackLink />
  </AuthLayout>
);
