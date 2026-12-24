import { Link } from '@tanstack/react-router';
import type { RunGuestHintProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';

const { run } = resources.chat;

/** Beside the Run toggle, which a Guest cannot use: why, and the way to an account. `id` is what the toggle is described by. */
export const RunGuestHint = ({ id }: RunGuestHintProps) => (
  <span className="flex items-center gap-2.5 surface-hint rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap max-sm:order-first max-sm:w-full max-sm:py-0">
    <span id={id}>{run.guest}</span>
    <Link
      to="/auth"
      className="font-medium underline decoration-faint underline-offset-3 max-sm:flex max-sm:min-h-11 max-sm:items-center"
    >
      {resources.account.signUp}
    </Link>
  </span>
);
