import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useAllowance } from '@/modules/chat/hooks/composer/useAllowance';
import { allowanceLinkClass } from '@/modules/chat/utils/allowance/linkClass';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatUsd } from '@/shared/utils/format/money';

const { messageAllowance, spendAllowance } = resources.chat;

/** A Metered user's messages left, or a verified user's spend left, under the composer; at zero the wall prompt takes its place. */
export const AllowanceCounter = () => {
  const { isGuest } = useAuth();
  const allowance = useAllowance();

  if (allowance?.status !== 'left') return null;
  const { isLow, read } = allowance;

  return (
    <output className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1.5 pt-2.5 text-xs">
      <span
        className={cn(
          'flex items-center gap-1.5 tabular-nums',
          isLow ? 'text-warning' : 'text-muted-foreground',
        )}
      >
        {isLow && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
        {read.kind === 'spend'
          ? spendAllowance.remaining(formatUsd(read.remaining), formatUsd(read.limit))
          : messageAllowance.remaining(read.remaining, read.limit)}
      </span>
      {read.kind === 'spend' && (
        <span className="text-faint">{spendAllowance.resets(formatUtcDay(read.resetsAt))}</span>
      )}
      {/* An unverified user's resend action is already in the verify-email reminder above. */}
      {isGuest && (
        <span className="text-faint">
          <Link to="/auth" className={cn(allowanceLinkClass, 'max-sm:py-3.5')}>
            {messageAllowance.counterAction}
          </Link>{' '}
          {messageAllowance.toKeepChatting}
        </span>
      )}
    </output>
  );
};
