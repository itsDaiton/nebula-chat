import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { ComposerBar } from '@/modules/chat/components/composer/ComposerBar';
import { useAllowance } from '@/modules/chat/hooks/composer/useAllowance';
import { useSettingsDialogStore } from '@/modules/settings/stores/dialog';
import type { ComposerNoticeProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { formatUtcDay } from '@/shared/utils/format/date';

const { messageAllowance, spendAllowance } = resources.chat;

/** The wall once an allowance is spent; an unverified user's is the verify-email reminder. */
export const AllowancePrompt = ({ className }: ComposerNoticeProps) => {
  const { needsEmailVerification } = useAuth();
  const allowance = useAllowance();
  const openSettings = useSettingsDialogStore((state) => state.openSettings);

  if (allowance?.status !== 'spent') return null;

  if (allowance.kind === 'spend') {
    return (
      <ComposerBar
        role="alert"
        className={className}
        title={spendAllowance.title}
        description={spendAllowance.resumes(allowance.resetsAt && formatUtcDay(allowance.resetsAt))}
        action={<Button onClick={() => openSettings('keys')}>{spendAllowance.useOwnKey}</Button>}
      />
    );
  }

  if (needsEmailVerification) return null;

  return (
    <ComposerBar
      role="alert"
      className={className}
      title={messageAllowance.title}
      description={messageAllowance.description}
      action={
        <Link to="/auth" className={buttonVariants()}>
          {messageAllowance.action}
        </Link>
      }
    />
  );
};
