import type { StepClockProps } from '@/modules/runs/types/types';
import { useNow } from '@/shared/hooks/useNow';
import { formatDuration } from '@/shared/utils/format/duration';

/** How long a running Step has taken so far; hidden, as its row's name would change every second. */
export const StepClock = ({ startedAt }: StepClockProps) => {
  const now = useNow(1000);
  return <span aria-hidden>{formatDuration(Math.max(0, now - Date.parse(startedAt)))}</span>;
};
