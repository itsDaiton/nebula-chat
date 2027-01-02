import type { RunElapsedProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { useNow } from '@/shared/hooks/useNow';
import { formatClock } from '@/shared/utils/format/duration';

/** How long a Run has been going, counting up beside its status. */
export const RunElapsed = ({ startedAt }: RunElapsedProps) => {
  const now = useNow(1000);
  const seconds = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000));

  // Hidden, or the button around it would change its name every second.
  return <span aria-hidden>{resources.runs.elapsed(formatClock(seconds))}</span>;
};
