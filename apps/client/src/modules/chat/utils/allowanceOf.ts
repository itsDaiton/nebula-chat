import type { Allowance, AllowanceKind, AllowanceRead } from '@/modules/chat/types/types';

// The cap is configurable, so the warning scales with it: 30% left, but never below one message.
const LOW_SHARE = 0.3;

/** Where the user's allowance stands; a refused send counts as spent, so the wall shows even on a stale read. */
export const allowanceOf = (
  read: AllowanceRead | null,
  reached: AllowanceKind | null,
): Allowance | null => {
  const spent = reached ?? (read?.remaining === 0 ? read.kind : null);
  if (spent) {
    return {
      status: 'spent',
      kind: spent,
      isReadSpent: read?.remaining === 0,
      resetsAt: read?.kind === 'spend' ? read.resetsAt : undefined,
    };
  }
  if (!read) return null;
  const isLow = read.remaining <= Math.max(1, Math.floor(read.limit * LOW_SHARE));
  return { status: 'left', isLow, read };
};
