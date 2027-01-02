import { StepClock } from '@/modules/runs/components/steps/StepClock';
import type { StepRowProps } from '@/modules/runs/types/types';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { resources } from '@/resources';
import { formatDuration } from '@/shared/utils/format/duration';

const look = 'ml-auto shrink-0 text-sm tabular-nums';

/** What ends a Step's line: its time, counting while it runs, or "Failed" in its place; nothing when unknown. */
export const StepTime = ({ step, isLive }: StepRowProps) => {
  const { status, startedAt } = step;
  if (status === 'failed') return <span className={look}>{resources.runs.stepStatus.failed}</span>;

  const duration = runDurationMs(step);
  const isCounting = status === 'running' && isLive;
  return (
    <span className={`${look} text-muted-foreground`}>
      {duration !== null && formatDuration(duration)}
      {isCounting && startedAt && <StepClock startedAt={startedAt} />}
    </span>
  );
};
