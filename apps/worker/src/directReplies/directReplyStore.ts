import type { MessageStore } from '@worker/messages/messageStore';

export type StoredSession = { id: string; model: string; mock: boolean };

/** Where a Direct reply reads its Session and history and persists its answer: Postgres in production. */
export type DirectReplyStore = MessageStore & {
  /** The Session, only when `userId` owns it. */
  findSession: (sessionId: string, userId: string) => Promise<StoredSession | null>;
};
