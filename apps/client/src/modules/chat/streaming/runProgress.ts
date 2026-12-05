import type { ChatMessage, RunEvent, RunProgress } from '@/modules/chat/types/types';
import type { RunStep } from '@/modules/runs/types/types';

export const EMPTY_RUN: RunProgress = { steps: [], status: null };

const withStep = (run: RunProgress, step: RunStep): RunProgress => ({
  ...run,
  steps: run.steps.some(({ id }) => id === step.id)
    ? run.steps.map((known) => (known.id === step.id ? step : known))
    : [...run.steps, step],
});

/** The reply after one Run event: its Steps keep the order they first started in. */
export const applyRunEvent = (reply: ChatMessage, event: RunEvent): ChatMessage => {
  const run = reply.run ?? EMPTY_RUN;
  if (event.type === 'run-finished') {
    return { ...reply, runId: event.runId, run: { ...run, status: event.status } };
  }
  const known = run.steps.find(({ id }) => id === event.stepId);
  if (event.type === 'step-finished') {
    return known ? { ...reply, run: withStep(run, { ...known, status: event.status }) } : reply;
  }
  // The same or a lower attempt is a replay of a Step already shown.
  if (known && event.attempt <= known.attempt) return reply;
  const { stepId: id, attempt, phase, agent: name, turn, parentStepId } = event;
  const step = { id, attempt, phase, name, turn, parentStepId };
  return {
    ...reply,
    // A re-run Output Step streams its tokens again, so what it wrote before goes.
    content: known && phase === 'output' ? '' : reply.content,
    run: withStep(run, { ...step, status: 'running' }),
  };
};
