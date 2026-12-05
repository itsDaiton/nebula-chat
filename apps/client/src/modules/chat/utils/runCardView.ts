import type { Run } from '@/libs/api/generated/model/run';
import type { RunProgress } from '@/modules/chat/types/types';
import { mapSavedRun } from '@/modules/chat/utils/mapSavedRun';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { groupSteps } from '@/modules/runs/utils/groupSteps';
import { formatDuration } from '@/shared/utils/format/duration';
import { resources } from '@/resources';

type RunCardInput = { live?: RunProgress; saved?: Run; isStreaming: boolean };

/** What the card draws: the live Run while the reply streams, else the saved one, with its status and summary line. */
export const runCardView = ({ live, saved, isStreaming }: RunCardInput) => {
  const run = live ?? (saved ? mapSavedRun(saved) : null);
  const duration = saved ? runDurationMs(saved) : null;
  const groups = groupSteps(run?.steps ?? []);
  const summary = [
    ...(run && !isStreaming ? [resources.runs.steps(run.steps.length)] : []),
    ...(duration === null || isStreaming ? [] : [formatDuration(duration)]),
  ].join(' · ');

  return {
    run,
    status: run?.status ?? (isStreaming ? ('running' as const) : null),
    groups,
    // A Run with no Orchestrator turn keeps the flat list it had before turns existed.
    hasTurns: groups.some(({ kind }) => kind === 'turn'),
    summary,
  };
};
