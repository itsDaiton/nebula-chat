import { MailCheckIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useResendVerification } from '@/modules/auth/hooks/useResendVerification';
import type { ResendVerificationButtonProps } from '@/modules/auth/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

export const ResendVerificationButton = ({
  variant = 'outline',
  block = false,
}: ResendVerificationButtonProps) => {
  const { user } = useAuth();
  const { mutate: resend, isPending } = useResendVerification();
  if (!user) return null;

  return (
    <Button
      variant={variant}
      size={block ? 'lg' : 'default'}
      className={block ? 'w-full' : 'shrink-0'}
      loading={isPending}
      onClick={() => resend(user.email)}
    >
      {!block && <MailCheckIcon />}
      {resources.auth.emailVerification.resend}
    </Button>
  );
};
