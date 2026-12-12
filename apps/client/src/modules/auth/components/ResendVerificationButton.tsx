import { MailCheckIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useResendVerification } from '@/modules/auth/hooks/useResendVerification';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

export const ResendVerificationButton = () => {
  const { user } = useAuth();
  const { mutate: resend, isPending } = useResendVerification();
  if (!user) return null;

  return (
    <Button
      variant="outline"
      className="shrink-0"
      loading={isPending}
      onClick={() => resend(user.email)}
    >
      <MailCheckIcon />
      {resources.auth.emailVerification.resend}
    </Button>
  );
};
