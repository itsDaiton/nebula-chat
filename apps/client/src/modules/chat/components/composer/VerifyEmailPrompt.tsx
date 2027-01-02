import { ResendButton } from '@/modules/auth/components/page/ResendButton';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { ComposerBar } from '@/modules/chat/components/composer/ComposerBar';
import { useAllowance } from '@/modules/chat/hooks/composer/useAllowance';
import type { ComposerNoticeProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';

const { emailVerification } = resources.auth;

/** Reminds an unverified Registered user to verify; once they hit the allowance, verifying is the way on. */
export const VerifyEmailPrompt = ({ className }: ComposerNoticeProps) => {
  const { needsEmailVerification } = useAuth();
  const allowance = useAllowance();
  const isSpent = allowance?.status === 'spent' && allowance.kind === 'message';

  if (!needsEmailVerification) return null;

  return (
    <ComposerBar
      role={isSpent ? 'alert' : 'status'}
      className={className}
      title={isSpent ? emailVerification.allowanceReachedTitle : emailVerification.title}
      description={
        isSpent ? emailVerification.allowanceReachedDescription : emailVerification.description
      }
      action={<ResendButton variant="default" />}
    />
  );
};
