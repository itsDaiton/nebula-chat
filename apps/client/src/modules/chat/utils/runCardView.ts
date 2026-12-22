import type { Run } from '@/libs/api/generated/model/run';
import type { RunCardInput, RunProgress } from '@/modules/chat/types/types';
import { mapSavedRun } from '@/modules/chat/utils/mapSavedRun';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { groupSteps } from '@/modules/runs/utils/groupSteps';
import { formatDuration } from '@/shared/utils/format/duration';
import { resources } from '@/resources';

// How many Steps an ended Run took, and for how long once it is saved.
const endedSummary = (run: RunProgress | null, saved: Run | undefined) => {
  const duration = saved ? runDurationMs(saved) : null;
  return [
    run && resources.runs.steps(run.steps.length),
    duration !== null && formatDuration(duration),
  ]
    .filter(Boolean)
    .join(' · ');
};

/** What the card draws: the live Run while the reply streams, else the saved one, with its status and summary line. */
export const runCardView = ({ live, saved, isStreaming }: RunCardInput) => {
  const run = live ?? (saved ? mapSavedRun(saved) : null);
  const groups = groupSteps(run?.steps ?? []);

  return {
    run,
    status: run?.status ?? (isStreaming ? ('running' as const) : null),
    groups,
    // A Run with no Orchestrator turn keeps the flat list it had before turns existed.
    hasTurns: groups.some(({ kind }) => kind === 'turn'),
    summary: isStreaming ? '' : endedSummary(run, saved),
  };
};
