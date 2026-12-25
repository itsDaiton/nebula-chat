import { Link } from '@tanstack/react-router';
import { LockIcon } from 'lucide-react';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useResendVerification } from '@/modules/auth/hooks/useResendVerification';
import type { LockedEffortNoteProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { parameters: text } = resources;
const linkClass = 'text-foreground-secondary underline underline-offset-3 hover:text-foreground';

/** Why a Metered user's slider stops early, and the way past it. `id` is what the slider is described by. */
export const LockedEffortNote = ({ id }: LockedEffortNoteProps) => {
  const { user, isGuest } = useAuth();
  const { mutate: resend, isPending } = useResendVerification();

  return (
    <p className="mt-[7px] flex items-center gap-1.5 text-xs text-muted-foreground">
      <LockIcon aria-hidden="true" className="size-3 shrink-0" />
      <span>
        <span id={id}>{isGuest ? text.lockedGuest : text.lockedUnverified}</span>{' '}
        {isGuest ? (
          <Link to="/auth" className={linkClass}>
            {resources.account.signUp}
          </Link>
        ) : (
          <Button
            type="button"
            variant="link"
            loading={isPending}
            onClick={() => user && resend(user.email)}
            className={`h-auto p-0 text-xs font-normal ${linkClass}`}
          >
            {isPending ? text.verifying : text.verify}
          </Button>
        )}
      </span>
    </p>
  );
};
