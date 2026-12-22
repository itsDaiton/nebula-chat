import { useGetMessageAllowance, useGetSpendAllowance } from '@/libs/api/generated/chat/chat';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import type { AllowanceRead } from '@/modules/chat/types/types';
import { allowanceOf } from '@/modules/chat/utils/allowanceOf';

// Never served stale, refetched on focus for a second tab; a failed read renders nothing, as the send's 403 stays the authority.
const LIVE_QUERY = { staleTime: 0, refetchOnWindowFocus: true, meta: { inlineError: true } };

/** A Metered user's Message allowance or a verified user's Spend allowance, never both; null until known. */
export const useAllowance = () => {
  const { isGuest, isRegistered, needsEmailVerification } = useAuth();
  const isMetered = isGuest || needsEmailVerification;
  // A verified user is past the Message allowance, even one refused at it before verifying.
  const reached = useChatStreamStore(({ allowanceReached }) =>
    allowanceReached === 'message' && !isMetered ? null : allowanceReached,
  );
  const isVerified = isRegistered && !needsEmailVerification;
  const message = useGetMessageAllowance({ query: { ...LIVE_QUERY, enabled: isMetered } }).data;
  const spend = useGetSpendAllowance({ query: { ...LIVE_QUERY, enabled: isVerified } }).data;

  let read: AllowanceRead | null = null;
  if (isMetered && message?.metered) read = { kind: 'message', ...message };
  if (isVerified && spend?.capped) read = { kind: 'spend', ...spend };
  return allowanceOf(read, reached);
};
