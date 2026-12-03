import { useGetSpendAllowance } from '@/libs/api/generated/chat/chat';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { ALLOWANCE_QUERY, allowanceState } from '@/modules/chat/utils/allowanceState';

/** A verified Registered user's monthly Spend allowance, read live; `null` for everyone else or until known. */
export const useSpendAllowance = () => {
  const { isRegistered, needsEmailVerification } = useAuth();
  const isVerified = isRegistered && !needsEmailVerification;
  const isReached = useChatStreamStore((state) => state.isSpendAllowanceReached);
  // The Message allowance is empty for a verified user, so this is its own read.
  const { data } = useGetSpendAllowance({ query: { ...ALLOWANCE_QUERY, enabled: isVerified } });

  return allowanceState(isVerified && data?.capped ? data : null, isReached);
};
