import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authClient } from '@/libs/auth/client';
import { verifyEmailCallbackUrl } from '@/modules/auth/utils/authCallbackUrl';
import { runAuthRequest } from '@/modules/auth/utils/runAuthRequest';
import { resources } from '@/resources';

/** Re-sends the signed-in user's verification email; the query client toasts a failure. */
export const useResendVerification = () =>
  useMutation({
    mutationFn: (email: string) =>
      runAuthRequest(() =>
        authClient.sendVerificationEmail({ email, callbackURL: verifyEmailCallbackUrl() }),
      ),
    onSuccess: () => {
      toast.success(resources.auth.emailVerification.sent);
    },
  });
