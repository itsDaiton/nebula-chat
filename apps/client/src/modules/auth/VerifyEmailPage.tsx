import { Link, getRouteApi } from '@tanstack/react-router';
import { CardSkeleton } from '@/shared/components/form/CardSkeleton';
import { AuthLayout } from '@/modules/auth/components/AuthLayout';
import { CardStatus } from '@/shared/components/form/CardStatus';
import { ResendVerificationButton } from '@/modules/auth/components/ResendVerificationButton';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { resources } from '@/resources';
import { buttonVariants } from '@/shared/components/ui/button';

const { verifyEmail } = resources.auth;
const routeApi = getRouteApi('/_app/auth/verify-email');

/**
 * /auth/verify-email — better-auth verifies the emailed token, refreshes the session cookie and
 * redirects here, adding `?error=TOKEN_EXPIRED` (or another code) when it rejects the token.
 */
export const VerifyEmailPage = () => {
  const { error } = routeApi.useSearch();
  const { user, isPending, needsEmailVerification } = useAuth();
  // Wait for the refreshed session rather than flash a failure on a valid link.
  if (!error && isPending) {
    return (
      <AuthLayout>
        <CardSkeleton label={verifyEmail.loading} />
      </AuthLayout>
    );
  }

  // Trust the session, not the bare URL: success means the email reads as verified.
  const isVerified = !error && user?.emailVerified === true;
  const failure = error === 'TOKEN_EXPIRED' ? verifyEmail.linkExpired : verifyEmail.linkInvalid;
  const outcome = isVerified
    ? ({
        title: verifyEmail.verifiedTitle,
        status: 'success',
        message: verifyEmail.verified,
      } as const)
    : ({ title: verifyEmail.failedTitle, status: 'error', message: failure } as const);

  return (
    <AuthLayout>
      <CardStatus {...outcome}>
        {needsEmailVerification && <ResendVerificationButton variant="default" block />}
        <Link
          to="/"
          className={buttonVariants({
            variant: isVerified ? 'default' : 'outline',
            size: 'lg',
            className: 'w-full',
          })}
        >
          {verifyEmail.startChatting}
        </Link>
      </CardStatus>
    </AuthLayout>
  );
};
