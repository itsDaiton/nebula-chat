import { Link } from '@tanstack/react-router';
import type { RunGuestHintProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';

const { run } = resources.chat;

/** Beside the Run toggle, which a Guest cannot use: why, and the way to an account. `id` is what the toggle is described by. */
export const RunGuestHint = ({ id }: RunGuestHintProps) => (
  <span className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground max-sm:order-first max-sm:w-full max-sm:pl-1.5">
    <span id={id}>{run.guest}</span>
    <Link
      to="/auth"
      className="text-foreground-secondary underline decoration-faint underline-offset-3 hover:text-foreground max-sm:flex max-sm:min-h-11 max-sm:items-center"
    >
      {resources.account.signUp}
    </Link>
  </span>
);
