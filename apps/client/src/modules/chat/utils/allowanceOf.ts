import type { Allowance, AllowanceKind, AllowanceRead } from '@/modules/chat/types/types';

// The cap is configurable, so the warning scales with it: 30% left.
const LOW_SHARE = 0.3;

// Messages are whole, so their line rounds down but never below one. Dollars are not: a $1 allowance is low at 30 cents.
const lowFrom = ({ kind, limit }: AllowanceRead) =>
  kind === 'message' ? Math.max(1, Math.floor(limit * LOW_SHARE)) : limit * LOW_SHARE;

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
  return { status: 'left', isLow: read.remaining <= lowFrom(read), read };
};
