import type { HistoryMessage } from '@worker/llm/history';

export type StoredSession = { id: string; model: string };

export type StoredMessage = { id: string; role: HistoryMessage['role']; content: string };

/** Where a Direct reply reads its Session and history and persists its answer: Postgres in production. */
export type DirectReplyStore = {
  /** The Session, only when `userId` owns it. */
  findSession: (sessionId: string, userId: string) => Promise<StoredSession | null>;
  /** The Session's latest Messages, newest first. */
  findRecentMessages: (sessionId: string, limit: number) => Promise<StoredMessage[]>;
  createAssistantMessage: (message: {
    id: string;
    sessionId: string;
    content: string;
    tokenCount: number | null;
    /** Replayed from the response cache; omitted for a live reply. */
    cached?: boolean;
  }) => Promise<void>;
};
