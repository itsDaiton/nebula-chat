import type { RunStatusTextProps } from '@/modules/runs/types/types';
import { endStatusColor } from '@/modules/runs/utils/endStatusColor';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A Run's status as a word in its colour, where a badge would be too heavy. */
export const RunStatusText = ({ status, withDot = false }: RunStatusTextProps) => (
  <span className={cn('inline-flex items-center gap-1.5', endStatusColor(status))}>
    {withDot && <span className="size-1.5 rounded-full bg-current" />}
    <span className="first-letter:uppercase">{resources.runs.status[status]}</span>
  </span>
);
