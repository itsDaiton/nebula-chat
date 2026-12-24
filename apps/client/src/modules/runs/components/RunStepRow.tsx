import { CircleDashedIcon } from 'lucide-react';
import { StepStatusIcon } from '@/modules/runs/components/StepStatusIcon';
import type { RunStepRowProps } from '@/modules/runs/types/types';
import { stepLabel } from '@/modules/runs/utils/stepLabel';
import { stepTime } from '@/modules/runs/utils/stepTime';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A Step's line: its state, what it does, the Agent or tool doing it, and how long it took. */
export const RunStepRow = ({ step, isLive }: RunStepRowProps) => {
  const { name, phase, status } = step;
  const label = stepLabel(name);
  const time = stepTime(step);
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
        <StepStatusIcon status={status} />
      )}
      <span className="truncate">{label}</span>
      {/* An Intake Agent is named by its label alone. */}
      {phase !== 'intake' && label !== name && (
        <span className="shrink-0 text-sm text-muted-foreground">{name}</span>
      )}
      {time && (
        <span
          className={cn(
            'ml-auto shrink-0 text-sm tabular-nums',
            status !== 'failed' && 'text-muted-foreground',
          )}
        >
          {time}
        </span>
      )}
    </span>
  );
};
