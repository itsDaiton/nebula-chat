import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useShownAllowance } from '@/modules/chat/hooks/useShownAllowance';
import { allowanceLinkClass } from '@/modules/chat/utils/allowanceLinkClass';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatUsd } from '@/shared/utils/format/money';

const { messageAllowance, spendAllowance } = resources.chat;

/** A Metered user's messages left, or a verified user's spend left, under the composer; at zero the wall prompt takes its place. */
export const MessageAllowanceCounter = () => {
  const { isGuest } = useAuth();
  const shown = useShownAllowance();

  if (!shown) return null;

  return (
    <output className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1.5 pt-2.5 text-[11.5px]">
      <span
        className={cn(
          'flex items-center gap-1.5 font-mono',
          shown.isLow ? 'text-warning' : 'text-muted-foreground',
        )}
      >
        {shown.isLow && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
        {shown.kind === 'spend'
          ? spendAllowance.remaining(
              formatUsd(shown.allowance.remaining),
              formatUsd(shown.allowance.limit),
            )
          : messageAllowance.remaining(shown.allowance.remaining, shown.allowance.limit)}
      </span>
      {shown.kind === 'spend' && (
        <span className="text-faint">
          {spendAllowance.resets(formatUtcDay(shown.allowance.resetsAt))}
        </span>
      )}
      {/* An unverified user's resend action is already in the verify-email reminder above. */}
      {shown.kind === 'message' && isGuest && (
        <span className="text-faint">
          <Link to="/auth" className={allowanceLinkClass}>
            {messageAllowance.counterAction}
          </Link>{' '}
          {messageAllowance.toKeepChatting}
        </span>
      )}
    </output>
  );
};
