import { and, eq } from 'drizzle-orm';
import { runs, sessions } from '@nebula-chat/db';
import { db } from '@worker/db';
import { messageRepository } from '@worker/messages/messageRepository';
import type { RunStore } from '@worker/runs/stores/runStore';

/** The Postgres `RunStore`. Owner-scoped like the server's reads (ADR-0010 §2). */
export const runRepository: RunStore = {
  ...messageRepository,
  async findRun(runId, userId) {
    const [row] = await db
      .select({ id: runs.id, mock: sessions.mock })
      .from(runs)
      .innerJoin(sessions, eq(runs.sessionId, sessions.id))
      .where(and(eq(runs.id, runId), eq(runs.userId, userId)));
    return row ?? null;
  },
  async markRunning(runId, tokenBudget) {
    await db
      .update(runs)
      .set({ status: 'running', tokenBudget, startedAt: new Date() })
      .where(eq(runs.id, runId));
  },
  async markWaiting(runId, tokensUsed) {
    const rows = await db
      .update(runs)
      .set({ status: 'waiting', tokensUsed })
      .where(and(eq(runs.id, runId), eq(runs.status, 'running')))
      .returning({ id: runs.id });
    return rows.length > 0;
  },
  async saveBrief(runId, brief) {
    await db.update(runs).set({ brief }).where(eq(runs.id, runId));
  },
  async finishRun(runId, { status, tokensUsed }) {
    await db
      .update(runs)
      .set({ status, tokensUsed, finishedAt: new Date() })
      .where(eq(runs.id, runId));
  },
};
