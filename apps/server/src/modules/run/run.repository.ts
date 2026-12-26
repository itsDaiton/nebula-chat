import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { messages, runs, steps, onlyRow } from '@nebula-chat/db';
import type { DbTransaction } from '@nebula-chat/db';
import { db } from '@server/db';
import type { RunWithSteps } from '@server/modules/run/run.types';

const loadWithSteps = async (where: SQL | undefined): Promise<RunWithSteps | null> => {
  const [run] = await db.select().from(runs).where(where);
  if (!run) return null;
  const rows = await db
    .select()
    .from(steps)
    .where(eq(steps.runId, run.id))
    .orderBy(asc(steps.startedAt), asc(steps.turn), asc(steps.id));
  // Postgres cannot tie a Step's `jsonb` payload to its phase; the response schema checks it on the way out.
  return { ...run, steps: rows as RunWithSteps['steps'] };
};

// While a Run waits, its questions are its only assistant Messages, so the latest is the one it waits on.
// Scoped to its Session, which holds them all, because `run_id` has no index.
const currentQuestionQuery = () =>
  db
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(
        eq(messages.sessionId, runs.sessionId),
        eq(messages.runId, runs.id),
        eq(messages.role, 'assistant'),
      ),
    )
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(1);

export const runRepository: {
  createTx: (
    tx: DbTransaction,
    data: { userId: string; sessionId: string; messageId: string },
  ) => Promise<{ id: string }>;
  /** Moves the Session's `waiting` Run to `queued` in one conditional update; null when none is waiting or the timeout won. */
  claimWaitingTx: (
    tx: DbTransaction,
    sessionId: string,
    userId: string,
  ) => Promise<{ id: string; messageId: string; questionMessageId: string | null } | null>;
  findWaiting: (filter: {
    sessionId?: string;
    userId?: string;
  }) => Promise<{ id: string; sessionId: string; questionMessageId: string | null }[]>;
  /** The User's Run a worker has yet to finish in this Session; null when none is queued or running. */
  findInFlight: (sessionId: string, userId: string) => Promise<{ id: string } | null>;
  countCompletedSteps: (runId: string) => Promise<number>;
  /** The User's own Run with its Steps in execution order; null when it is missing or someone else's. */
  findOwnedWithSteps: (runId: string, userId: string) => Promise<RunWithSteps | null>;
  /** Any User's Run with its Steps; only the audited Admin read may call it. */
  findAnyWithSteps: (runId: string) => Promise<RunWithSteps | null>;
} = {
  async createTx(tx, data) {
    return onlyRow(await tx.insert(runs).values(data).returning({ id: runs.id }));
  },
  async claimWaitingTx(tx, sessionId, userId) {
    const [row] = await tx
      .update(runs)
      .set({ status: 'queued' })
      .where(
        and(eq(runs.sessionId, sessionId), eq(runs.userId, userId), eq(runs.status, 'waiting')),
      )
      .returning({
        id: runs.id,
        messageId: runs.messageId,
        questionMessageId: sql<string | null>`(${currentQuestionQuery()})`,
      });
    return row ?? null;
  },
  async findWaiting({ sessionId, userId }) {
    return db
      .select({
        id: runs.id,
        sessionId: runs.sessionId,
        questionMessageId: sql<string | null>`(${currentQuestionQuery()})`,
      })
      .from(runs)
      .where(
        and(
          eq(runs.status, 'waiting'),
          sessionId ? eq(runs.sessionId, sessionId) : undefined,
          userId ? eq(runs.userId, userId) : undefined,
        ),
      );
  },
  async findInFlight(sessionId, userId) {
    const [row] = await db
      .select({ id: runs.id })
      .from(runs)
      .where(
        and(
          eq(runs.sessionId, sessionId),
          eq(runs.userId, userId),
          inArray(runs.status, ['queued', 'running']),
        ),
      )
      .orderBy(desc(runs.createdAt))
      .limit(1);
    return row ?? null;
  },
  async countCompletedSteps(runId) {
    const [row] = await db
      .select({ total: count() })
      .from(steps)
      .where(and(eq(steps.runId, runId), eq(steps.status, 'completed')));
    return row?.total ?? 0;
  },
  findOwnedWithSteps: (runId, userId) =>
    loadWithSteps(and(eq(runs.id, runId), eq(runs.userId, userId))),
  findAnyWithSteps: (runId) => loadWithSteps(eq(runs.id, runId)),
};
