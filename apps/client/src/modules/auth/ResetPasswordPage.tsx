import { Link, getRouteApi } from '@tanstack/react-router';
import { toast } from 'sonner';
import { AuthForm } from '@/modules/auth/components/form/AuthForm';
import { AuthLayout } from '@/modules/auth/components/page/AuthLayout';
import { CardStatus } from '@/shared/components/form/CardStatus';
import { BackLink } from '@/modules/auth/components/page/BackLink';
import { AuthRequestError } from '@/modules/auth/utils/authRequestError';
import { resetPasswordForm } from '@/modules/auth/utils/authForms';
import { resources } from '@/resources';
import { buttonVariants } from '@/shared/components/ui/button';

const { resetPassword } = resources.auth;
const routeApi = getRouteApi('/_app/auth/reset-password');

/** /auth/reset-password — better-auth redirects the emailed link here with `?token` or `?error`. */
export const ResetPasswordPage = () => {
  const { token, error } = routeApi.useSearch();
  const navigate = routeApi.useNavigate();

  // A spent, expired or hand-edited token only shows up on submit; show the same state as a bad link.
  const showInvalidLink = (requestError: Error) => {
    if (requestError instanceof AuthRequestError && requestError.authCode === 'INVALID_TOKEN') {
      void navigate({ search: { error: 'INVALID_TOKEN' }, replace: true });
    }
  };

  // A reset ends every session and makes none, so the next step is signing in with the new password.
  const goToSignIn = () => {
    toast.success(resetPassword.done);
    void navigate({ to: '/auth', search: {} });
  };

  return (
    <AuthLayout>
      {token && error === undefined ? (
        <AuthForm
          config={resetPasswordForm(token)}
          onSuccess={goToSignIn}
          onError={showInvalidLink}
        />
      ) : (
        <CardStatus
          title={resetPassword.title}
          status="warning"
          message={resetPassword.linkInvalid}
        >
          <Link
            to="/auth/forgot-password"
            className={buttonVariants({ size: 'lg', className: 'w-full' })}
          >
            {resetPassword.requestNewLink}
          </Link>
        </CardStatus>
      )}
      <BackLink />
    </AuthLayout>
  );
};
