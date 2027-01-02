import type { RunEndExplanation, RunSummary } from '@/modules/runs/types/types';
import { stepLabel } from '@/modules/runs/utils/steps/label';
import { resources } from '@/resources';

const { end } = resources.runs;

const missingAgents = (brief: RunSummary['brief']): string[] => {
  const missing: unknown = brief?.missing;
  return Array.isArray(missing) ? missing.filter((name) => typeof name === 'string') : [];
};

const partialReason = ({ brief, steps }: RunSummary) => {
  const missing = missingAgents(brief);
  const reasons = [
    ...missing.map((name) => end.agentFailed(stepLabel(name), name)),
    ...steps
      .filter(({ status, name }) => status === 'failed' && !missing.includes(name))
      .map(({ name, turn }) => end.agentFailed(stepLabel(name), name, turn)),
  ];
  return reasons.length > 0 ? reasons.join(' ') : end.partialFallback;
};

const failedReason = ({ steps }: RunSummary) =>
  steps.findLast(({ status }) => status === 'failed')?.error?.message ?? end.failedFallback;

/** Why a Run ended short of `completed`; null for one that completed or is still going. */
export const explainRunEnd = (run: RunSummary): RunEndExplanation | null => {
  switch (run.status) {
    case 'partial':
      return { title: end.partialTitle, reason: partialReason(run) };
    case 'failed':
      return { title: end.failedTitle, reason: failedReason(run) };
    case 'cancelled':
      return { title: end.cancelledTitle, reason: end.cancelledReason };
    case 'completed':
    case 'queued':
    case 'running':
    case 'waiting':
    case null:
      return null;
  }
};
