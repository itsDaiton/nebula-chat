import { useMessageAllowance } from '@/modules/chat/hooks/useMessageAllowance';
import { useSpendAllowance } from '@/modules/chat/hooks/useSpendAllowance';

/** The allowance the composer's counter shows, spend before messages; null when neither has a counter to show (spent ones show a wall instead). */
export const useShownAllowance = () => {
  const message = useMessageAllowance();
  const spend = useSpendAllowance();

  if (spend.allowance && !spend.isSpent) {
    return { kind: 'spend', allowance: spend.allowance, isLow: spend.isLow } as const;
  }
  if (message.allowance && !message.isSpent) {
    return { kind: 'message', allowance: message.allowance, isLow: message.isLow } as const;
  }
  return null;
};
