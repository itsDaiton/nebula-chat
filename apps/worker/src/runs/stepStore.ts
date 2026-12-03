import type { StepPhase } from '@nebula-chat/contracts';
import type { ErrorEnvelope } from '@nebula-chat/errors';

/** Where a Run's Steps are persisted: Postgres in production. */
export type StepStore = {
  /** Writes the Step as `running` and returns its attempt: 1 when new, one more when it re-runs. */
  start: (step: {
    id: string;
    runId: string;
    phase: StepPhase;
    name: string;
    turn: number;
    parentStepId: string | null;
    input: unknown;
  }) => Promise<number>;
  /** What the Run's completed Steps used: the part of a resumed Run's total that will not be spent again. */
  completedTokens: (runId: string) => Promise<number>;
  finish: (
    stepId: string,
    result:
      | { status: 'completed'; output: unknown; tokens: number | null }
      | { status: 'failed'; error: ErrorEnvelope; tokens: number | null },
  ) => Promise<void>;
};
