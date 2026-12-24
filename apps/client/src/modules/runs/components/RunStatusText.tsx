import type { RunStatusTextProps } from '@/modules/runs/types/types';
import { endStatusColor } from '@/modules/runs/utils/endStatusColor';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A Run's status as a word in its colour, where a badge would be too heavy. */
export const RunStatusText = ({ status, className }: RunStatusTextProps) => (
  <span className={cn('inline-block first-letter:uppercase', endStatusColor(status), className)}>
    {resources.runs.status[status]}
  </span>
);
