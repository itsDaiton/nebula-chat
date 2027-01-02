import { and, desc, eq, sql } from 'drizzle-orm';
import { messages, runs } from '@nebula-chat/db';
import { db } from '@worker/db';
import type { WaitingRunStore } from '@worker/runs/stores/waiting/store';

export const waitingRunRepository: WaitingRunStore = {
  async settleWaiting(runId, next, questionMessageId) {
    // While a Run waits, its questions are its only assistant Messages, so the latest is the one waited on.
    // Scoped to its Session, which holds them all, because `run_id` has no index.
    const currentQuestion = db
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.sessionId, runs.sessionId),
          eq(messages.runId, runId),
          eq(messages.role, 'assistant'),
        ),
      )
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(1);
    const [row] = await db
      .update(runs)
      .set(next === 'cancelled' ? { status: next, finishedAt: new Date() } : { status: next })
      .where(
        and(
          eq(runs.id, runId),
          eq(runs.status, 'waiting'),
          sql`${questionMessageId} = (${currentQuestion})`,
        ),
      )
      .returning({ userId: runs.userId, sessionId: runs.sessionId, messageId: runs.messageId });
    return row ?? null;
  },
};
