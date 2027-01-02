import type { ModelParameters, ModelProvider } from '@nebula-chat/contracts';
import type { ModelCallOutcome } from '@nebula-chat/db';

/** Who and what a call was for; a Step later passes its own `runId`, `stepId` and `agent`. */
export type ModelCallSubject = {
  /** Names the call across retries: a Direct reply's stream id, a Step's id. */
  idempotencyKey: string;
  userId: string;
  sessionId: string;
  runId?: string;
  stepId?: string;
  agent?: string;
  provider: ModelProvider;
  model: string;
  /** What the call was sent with; empty for a replay, which sent nothing. */
  parameters: ModelParameters;
  /** The call ran on the User's Own key; absent means the Operator key. */
  ownKey?: boolean;
  /** Answered by a Mock Session's script, so it cost nothing; absent means a real call. */
  mock?: boolean;
};

/** What links a Direct reply's call to the assistant Message it produced. */
export type ModelCallLink = { messageId: string; contextMessages: number };

export type ModelCall = ModelCallSubject &
  Partial<ModelCallLink> & {
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
    tokensEstimated: boolean;
    costUsd: number;
    durationMs: number;
    outcome: ModelCallOutcome;
    cached: boolean;
  };

/** The append-only Model call ledger: Postgres in production. It keeps the first call recorded under a key. */
export type ModelCallLedger = {
  append: (call: ModelCall) => Promise<void>;
};
