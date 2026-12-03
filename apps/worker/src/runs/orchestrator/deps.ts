import type { DelegateToolDeps } from '@worker/runs/delegates/delegateTool';
import type { LoopEnding } from '@worker/runs/findings';
import type { RunLimits } from '@worker/runs/runLimits';

export type OrchestratorDeps = Omit<DelegateToolDeps, 'timeoutMs' | 'toolCallCap'> & {
  limits: RunLimits;
  /** Throws, having aborted the Run, when its User asked to stop it. */
  checkCancelled: () => Promise<void>;
  /** Persists the Clarifying question as an assistant Message linked to the Run. */
  saveQuestion: (question: { id: string; content: string }) => Promise<void>;
};

/** How the loop ended and which delegates failed, read by the graph once it has. */
export type LoopOutcome = { ending: LoopEnding; failedDelegates: string[] };
