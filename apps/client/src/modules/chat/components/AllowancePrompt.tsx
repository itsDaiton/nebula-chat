import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useAllowance } from '@/modules/chat/hooks/useAllowance';
import { allowanceLinkClass } from '@/modules/chat/utils/allowanceLinkClass';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { formatUtcDay } from '@/shared/utils/format/date';

const { messageAllowance, spendAllowance } = resources.chat;

/** The wall above the composer once an allowance is spent; an unverified user's is the verify-email reminder. */
export const AllowancePrompt = () => {
  const { needsEmailVerification } = useAuth();
  const allowance = useAllowance();
  const openSettings = useSettingsDialogStore((state) => state.openSettings);

  if (allowance?.status !== 'spent') return null;
  const isSpend = allowance.kind === 'spend';
  if (!isSpend && needsEmailVerification) return null;

  return (
    <p role="alert" className="mb-3 px-1.5 text-center text-[12.5px] text-muted-foreground">
      <span className="font-medium text-foreground">
        {isSpend ? spendAllowance.title : messageAllowance.title}
      </span>{' '}
      {isSpend ? (
        <>
          {spendAllowance.resumes(allowance.resetsAt && formatUtcDay(allowance.resetsAt))}{' '}
          <button type="button" className="underline" onClick={() => openSettings('keys')}>
            {spendAllowance.useOwnKey}
          </button>
        </>
      ) : (
        <>
          <Link to="/auth" className={allowanceLinkClass}>
            {messageAllowance.action}
          </Link>{' '}
          {messageAllowance.description}
        </>
      )}
    </p>
  );
};
