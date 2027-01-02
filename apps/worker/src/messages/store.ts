import type { HistoryMessage } from '@worker/llm/history';

export type StoredMessage = { id: string; role: HistoryMessage['role']; content: string };

/** A Session's Messages as a reply reads and writes them: Postgres in production. */
export type MessageStore = {
  /** The Session's latest Messages, newest first. */
  findRecentMessages: (sessionId: string, limit: number) => Promise<StoredMessage[]>;
  /** Written once under its id: a retry after a crash finds its answer already there. */
  createAssistantMessage: (message: {
    id: string;
    sessionId: string;
    /** The Run the Message answers; omitted for a Direct reply. */
    runId?: string;
    content: string;
    tokenCount: number | null;
    /** Replayed from the response cache; omitted for a live reply. */
    cached?: boolean;
  }) => Promise<void>;
};
