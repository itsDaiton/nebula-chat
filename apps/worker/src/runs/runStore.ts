import type { RunEndStatus } from '@nebula-chat/contracts';
import type { StoredMessage } from '@worker/directReplies/directReplyStore';
import type { Brief } from '@worker/runs/brief';

/** Where a Run reads its Session's Messages and records its progress: Postgres in production. */
export type RunStore = {
  /** The Run, only when `userId` owns it. */
  findRun: (runId: string, userId: string) => Promise<{ id: string } | null>;
  /** The Session's latest Messages, newest first. */
  findRecentMessages: (sessionId: string, limit: number) => Promise<StoredMessage[]>;
  markRunning: (runId: string, tokenBudget: number) => Promise<void>;
  /** Moves a `running` Run to `waiting`; false when something else (a cancel) already settled it. */
  markWaiting: (runId: string, tokensUsed: number) => Promise<boolean>;
  saveBrief: (runId: string, brief: Brief) => Promise<void>;
  finishRun: (runId: string, end: { status: RunEndStatus; tokensUsed: number }) => Promise<void>;
  createAssistantMessage: (message: {
    id: string;
    sessionId: string;
    runId: string;
    content: string;
    tokenCount: number;
  }) => Promise<void>;
};
