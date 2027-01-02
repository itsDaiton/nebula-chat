import { CircleDashedIcon } from 'lucide-react';
import { StepTime } from '@/modules/runs/components/steps/StepTime';
import { StepIcon } from '@/modules/runs/components/steps/StepIcon';
import type { StepRowProps } from '@/modules/runs/types/types';
import { stepLabel } from '@/modules/runs/utils/steps/label';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A Step's line: its state, what it does, the Agent or tool doing it, and how long it took. */
export const StepRow = ({ step, isLive }: StepRowProps) => {
  const { name, phase, status } = step;
  const label = stepLabel(name);
  const isRunning = status === 'running';

  return (
    <span
      className={cn(
        'flex h-(--step-row) min-w-0 items-center gap-2.5 text-foreground-secondary',
        isRunning && (isLive ? 'text-foreground' : 'text-muted-foreground'),
        status === 'failed' && 'text-destructive',
      )}
    >
      {/* A Run that ended leaves no Step running: one without an end was cut short. */}
      {isRunning && !isLive ? (
        <CircleDashedIcon
          role="img"
          aria-label={resources.runs.stepUnfinished}
          className="size-[15px] shrink-0 text-faint"
        />
      ) : (
        <StepIcon status={status} />
      )}
      <span className="truncate">{label}</span>
      {/* An Intake Agent is named by its label alone. */}
      {phase !== 'intake' && label !== name && (
        <span className="shrink-0 text-sm text-muted-foreground">{name}</span>
      )}
      <StepTime step={step} isLive={isLive} />
    </span>
  );
};
