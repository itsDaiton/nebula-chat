import { and, eq } from 'drizzle-orm';
import { runs } from '@nebula-chat/db';
import { db } from '@worker/db';
import type { WaitingRunStore } from '@worker/runs/waitingRunStore';

/** The Postgres `WaitingRunStore`. */
export const waitingRunRepository: WaitingRunStore = {
  async settleWaiting(runId, next) {
    const [row] = await db
      .update(runs)
      .set(next === 'cancelled' ? { status: next, finishedAt: new Date() } : { status: next })
      .where(and(eq(runs.id, runId), eq(runs.status, 'waiting')))
      .returning({ userId: runs.userId, sessionId: runs.sessionId, messageId: runs.messageId });
    return row ?? null;
  },
};
