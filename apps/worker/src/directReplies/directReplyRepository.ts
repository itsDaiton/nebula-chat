import { and, eq } from 'drizzle-orm';
import { sessions } from '@nebula-chat/db';
import { db } from '@worker/db';
import type { DirectReplyStore } from '@worker/directReplies/directReplyStore';
import { messageRepository } from '@worker/messages/messageRepository';

/** The Postgres `DirectReplyStore`. Owner-scoped like the server's reads (ADR-0010 §2). */
export const directReplyRepository: DirectReplyStore = {
  ...messageRepository,
  async findSession(sessionId, userId) {
    const [row] = await db
      .select({ id: sessions.id, model: sessions.model, mock: sessions.mock })
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
    return row ?? null;
  },
};
