import { isAllowanceLow } from '@/modules/chat/utils/isAllowanceLow';

/** What an allowance read says: the read itself, whether it runs low, and whether it is spent (a refused send counts, so the wall shows on a stale read). */
export const allowanceState = <T extends { remaining: number; limit: number }>(
  allowance: T | null,
  isReached: boolean,
) => ({
  allowance,
  isLow: allowance !== null && isAllowanceLow(allowance.remaining, allowance.limit),
  isSpent: isReached || allowance?.remaining === 0,
});

// Never served stale, refetched on focus for a second tab; a failed read renders nothing, as the send's 403 stays the authority.
export const ALLOWANCE_QUERY = {
  staleTime: 0,
  refetchOnWindowFocus: true,
  meta: { inlineError: true },
} as const;
