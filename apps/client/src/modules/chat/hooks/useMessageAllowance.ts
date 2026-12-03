import { useGetMessageAllowance } from '@/libs/api/generated/chat/chat';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { ALLOWANCE_QUERY, allowanceState } from '@/modules/chat/utils/allowanceState';

/** A Metered user's Message allowance, read live from the server; `null` until it is known. */
export const useMessageAllowance = () => {
  const { isGuest, needsEmailVerification } = useAuth();
  const isMetered = isGuest || needsEmailVerification;
  const isReached = useChatStreamStore((state) => state.isMessageAllowanceReached);
  const { data } = useGetMessageAllowance({ query: { ...ALLOWANCE_QUERY, enabled: isMetered } });

  return allowanceState(isMetered && data?.metered ? data : null, isReached);
};
