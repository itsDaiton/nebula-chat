import { Link, getRouteApi } from '@tanstack/react-router';
import { AuthLayout } from '@/modules/auth/components/page/AuthLayout';
import { AuthOutcome } from '@/modules/auth/components/page/AuthOutcome';
import { SignInPanel } from '@/modules/auth/components/page/SignInPanel';
import { SignUpPanel } from '@/modules/auth/components/page/SignUpPanel';
import { useAuthPageStore } from '@/modules/auth/stores/page';
import { socialSignInOutcome } from '@/modules/auth/utils/authOutcome';
import { resources } from '@/resources';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

const routeApi = getRouteApi('/_app/auth/');

// Opt-in: a Guest can use the app without ever coming here.
export const AuthPage = () => {
  const search = routeApi.useSearch();
  const { form, outcome, reset } = useAuthPageStore();
  const resetOnLeave = useOnUnmount(reset);
  const shown = outcome ?? socialSignInOutcome(search);
  const panel = form === 'sign-in' ? <SignInPanel /> : <SignUpPanel />;

  return (
    <AuthLayout
      footer={
        !shown && (
          <Link
            to="/"
            className="inline-flex max-sm:min-h-11 items-center text-sm text-muted-foreground hover:text-foreground"
          >
            {resources.auth.page.continueWithoutAccount}
          </Link>
        )
      }
    >
      <div ref={resetOnLeave}>{shown ? <AuthOutcome outcome={shown} /> : panel}</div>
    </AuthLayout>
  );
};
