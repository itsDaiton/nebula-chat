import type { RunStep } from '@/modules/runs/types/types';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { resources } from '@/resources';
import { formatDuration } from '@/shared/utils/format/duration';

/** What ends a Step's line: how long it took, "Failed" in its place, or nothing until it ends. */
export const stepTime = (step: RunStep) => {
  if (step.status === 'failed') return resources.runs.stepStatus.failed;
  const duration = runDurationMs(step);
  return duration === null ? null : formatDuration(duration);
};
