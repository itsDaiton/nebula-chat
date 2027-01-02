import type { Run } from '@/libs/api/generated/model/run';
import type { RunCardInput, RunCardView, RunProgress } from '@/modules/chat/types/types';
import { mapSavedRun } from '@/modules/chat/utils/run/mapSaved';
import { runDurationMs } from '@/modules/runs/utils/runDuration';
import { formatDuration } from '@/shared/utils/format/duration';
import { resources } from '@/resources';

const { runs: text } = resources;

// The stream reports neither Step times nor the Brief, so both come from the saved Run once it has them.
const withSaved = (live: RunProgress, saved: Run): RunProgress => ({
  ...live,
  brief: saved.brief,
  steps: live.steps.map((step) => {
    const known = saved.steps.find(({ id, attempt }) => id === step.id && attempt === step.attempt);
    return known
      ? { ...step, startedAt: known.startedAt, finishedAt: known.finishedAt, error: known.error }
      : step;
  }),
});

const toRun = ({ live, saved, isStreaming }: RunCardInput) => {
  if (!saved) return live ?? null;
  if (!live) return mapSavedRun(saved);
  const run = withSaved(live, saved);
  // A Run that ended while it waited had no stream left to say so.
  const hasEndedUnseen = !isStreaming && live.status === null && saved.finishedAt !== null;
  return hasEndedUnseen ? { ...run, status: mapSavedRun(saved).status } : run;
};

// How many Steps an ended Run took, and for how long once it is saved.
const endedSummary = (run: RunProgress | null, saved: Run | undefined) => {
  if (!run) return '';
  const steps = text.steps(run.steps.length);
  const duration = saved ? runDurationMs(saved) : null;
  return duration === null ? steps : text.stepsIn(steps, formatDuration(duration));
};

/** What the card draws: the live Run, filled in from the saved one, else the saved one alone, with its status and summary line. */
export const runCardView = (input: RunCardInput): RunCardView => {
  const { saved, isStreaming, stepsDone } = input;
  const run = toRun(input);
  if (stepsDone !== undefined) {
    return { run, status: 'waiting', summary: text.stepsDone(stepsDone), turn: 0 };
  }
  return {
    run,
    status: run?.status ?? (isStreaming ? 'running' : null),
    summary: isStreaming ? '' : endedSummary(run, saved),
    turn: isStreaming ? Math.max(0, ...(run?.steps ?? []).map((step) => step.turn)) : 0,
  };
};
