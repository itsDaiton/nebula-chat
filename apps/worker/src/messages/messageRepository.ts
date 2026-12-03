import { desc, eq } from 'drizzle-orm';
import { messages } from '@nebula-chat/db';
import { db } from '@worker/db';
import type { MessageStore } from '@worker/messages/messageStore';

/** The Postgres `MessageStore`, shared by the Direct reply and the Run. */
export const messageRepository: MessageStore = {
  async findRecentMessages(sessionId, limit) {
    return db
      .select({ id: messages.id, role: messages.role, content: messages.content })
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);
  },
  async createAssistantMessage({ id, sessionId, runId, content, tokenCount, cached }) {
    await db
      .insert(messages)
      .values({ id, sessionId, runId, role: 'assistant', content, tokenCount, cached })
      .onConflictDoNothing({ target: messages.id });
  },
};
