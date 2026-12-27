import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useResendVerification } from '@/modules/auth/hooks/useResendVerification';
import type { LockedEffortItemsProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/shared/components/ui/dropdown-menu';

const { parameters: text } = resources;

/** Why a Metered user's higher levels are locked, and the way past it. */
export const LockedEffortItems = ({ noteId }: LockedEffortItemsProps) => {
  const { user, isGuest } = useAuth();
  const { mutate: resend, isPending } = useResendVerification();

  return (
    <>
      <DropdownMenuSeparator />
      <p id={noteId} className="px-2.5 py-1.5 text-xs text-muted-foreground">
        {isGuest ? text.lockedGuest : text.lockedUnverified}
      </p>
      {isGuest ? (
        <DropdownMenuItem render={<Link to="/auth" />}>{resources.account.signUp}</DropdownMenuItem>
      ) : (
        <DropdownMenuItem
          closeOnClick={false}
          loading={isPending}
          onClick={() => user && resend(user.email)}
        >
          {isPending ? text.verifying : text.verify}
        </DropdownMenuItem>
      )}
    </>
  );
};
