import type { RunStatus } from '@/libs/api/generated/model/runStatus';
import type { RunStatusBadgeProps } from '@/modules/runs/types/types';
import { endStatusColor } from '@/modules/runs/utils/endStatusColor';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

// Status colours only for status: an ended Run takes one, a Run still going stays neutral.
const tone: Partial<Record<RunStatus, string>> = {
  completed: `border-success/40 bg-success/8 ${endStatusColor('completed')}`,
  partial: `border-warning/40 bg-warning/8 ${endStatusColor('partial')}`,
  failed: `border-destructive/40 bg-destructive/8 ${endStatusColor('failed')}`,
  cancelled: 'border-dashed text-faint line-through',
};

export const RunStatusBadge = ({ status, withDot = false, className }: RunStatusBadgeProps) => (
  <span
    className={cn(
      'inline-flex h-[19px] shrink-0 items-center gap-1 rounded-md border border-border-strong px-1.5 font-mono text-[10.5px] font-medium whitespace-nowrap text-muted-foreground',
      tone[status],
      className,
    )}
  >
    {withDot && <span className="size-1.5 rounded-full bg-current" />}
    {resources.runs.status[status]}
  </span>
);
