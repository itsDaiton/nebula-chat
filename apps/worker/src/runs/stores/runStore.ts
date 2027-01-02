import type { RunEndStatus } from '@nebula-chat/contracts';
import type { MessageStore } from '@worker/messages/messageStore';
import type { Brief } from '@worker/runs/brief';

/** Where a Run reads its Session's Messages and records its progress: Postgres in production. */
export type RunStore = MessageStore & {
  /** The Run and whether its Session is mock, only when `userId` owns it. */
  findRun: (runId: string, userId: string) => Promise<{ id: string; mock: boolean } | null>;
  markRunning: (runId: string, tokenBudget: number) => Promise<void>;
  /** Moves a `running` Run to `waiting`; false when something else (a cancel) already settled it. */
  markWaiting: (runId: string, tokensUsed: number) => Promise<boolean>;
  saveBrief: (runId: string, brief: Brief) => Promise<void>;
  finishRun: (runId: string, end: { status: RunEndStatus; tokensUsed: number }) => Promise<void>;
};
