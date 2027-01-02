import { eq, desc, ilike, and, or, exists, isNull, isNotNull, sql } from 'drizzle-orm';
import { messages, sessions, onlyRow } from '@nebula-chat/db';
import type { ModelParameters } from '@nebula-chat/contracts';
import type { DbClient, DbTransaction } from '@nebula-chat/db';
import { db } from '@server/db';
import { paginationConfig } from '@server/config/pagination.config';
import { keysetAfter, slicePage } from '@server/utils/query/pagination';
import { containsPattern } from '@server/utils/query/search';
import type { CreateSessionDTO, SessionIdParams } from '@server/modules/session/session.types';

// Drizzle drops table names in a single-table select, so the count's join keys are qualified by hand.
const messageCount = sql<number>`(select count(*)::int from ${messages} where ${sql.identifier('messages')}.${sql.identifier('session_id')} = ${sql.identifier('sessions')}.${sql.identifier('id')})`;

const sessionColumns = {
  id: sessions.id,
  title: sessions.title,
  createdAt: sessions.createdAt,
  archived: sql<boolean>`${sessions.archivedAt} is not null`,
  archivedAt: sessions.archivedAt,
  messageCount,
  replyMode: sessions.replyMode,
  mock: sessions.mock,
  parameters: sessions.parameters,
};

// The default list and search leave archived Sessions out; `?archived=true` shows only those.
const archivedFilter = (archived: boolean) =>
  archived ? isNotNull(sessions.archivedAt) : isNull(sessions.archivedAt);

export const sessionRepository = {
  async create({ title, replyMode, mock }: CreateSessionDTO, userId: string) {
    return onlyRow(
      await db
        .insert(sessions)
        .values({ title, replyMode, mock, userId })
        .returning(sessionColumns),
    );
  },
  // Every read is owner-scoped (ADR-0010 §2): another user's session reads as absent (a 404, never a 403 that leaks it).
  async findById({ sessionId }: SessionIdParams, userId: string) {
    const [row] = await db
      .select(sessionColumns)
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
    return row ?? null;
  },
  async findAll(
    userId: string,
    limit = paginationConfig.defaultLimit,
    cursor?: string,
    archived = false,
  ) {
    const cursorFilter = cursor
      ? keysetAfter(
          'desc',
          [sessions.createdAt, sessions.id],
          sql`select ${sessions.createdAt}, ${sessions.id} from ${sessions} where ${sessions.id} = ${cursor} and ${sessions.userId} = ${userId}`,
        )
      : undefined;

    const rows = await db
      .select(sessionColumns)
      .from(sessions)
      .where(and(eq(sessions.userId, userId), archivedFilter(archived), cursorFilter))
      .orderBy(desc(sessions.createdAt), desc(sessions.id))
      .limit(limit + 1);

    const { items, nextCursor, hasMore } = slicePage(rows, limit);
    return { sessions: items, nextCursor, hasMore };
  },
  // The whole row, for a send; pass the transaction to read it inside one.
  async findOwned(id: string, userId: string, executor: DbClient | DbTransaction = db) {
    const [row] = await executor
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)));
    return row ?? null;
  },
  async updateModelTx(tx: DbTransaction, id: string, model: string) {
    await tx.update(sessions).set({ model, updatedAt: new Date() }).where(eq(sessions.id, id));
  },
  async updateParametersTx(tx: DbTransaction, id: string, parameters: ModelParameters) {
    await tx.update(sessions).set({ parameters, updatedAt: new Date() }).where(eq(sessions.id, id));
  },
  // Matches a Session's title or any of its Messages; `matchedContent` is the earliest matching Message's content, if any.
  async search(userId: string, query: string, archived = false, limit = paginationConfig.maxLimit) {
    const pattern = containsPattern(query);
    const messageMatch = and(eq(messages.sessionId, sessions.id), ilike(messages.content, pattern));
    return db
      .select({
        ...sessionColumns,
        matchedContent: sql<
          string | null
        >`(select ${messages.content} from ${messages} where ${messageMatch} order by ${messages.createdAt}, ${messages.id} limit 1)`,
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, userId),
          archivedFilter(archived),
          or(
            ilike(sessions.title, pattern),
            exists(
              db
                .select({ one: sql`1` })
                .from(messages)
                .where(messageMatch),
            ),
          ),
        ),
      )
      .orderBy(desc(sessions.createdAt))
      .limit(limit);
  },
  // Idempotent: an already-archived Session keeps its original `archivedAt`.
  async archive(id: string, userId: string) {
    const [row] = await db
      .update(sessions)
      .set({ archivedAt: sql`coalesce(${sessions.archivedAt}, now())` })
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
      .returning(sessionColumns);
    return row ?? null;
  },
  async restore(id: string, userId: string) {
    const [row] = await db
      .update(sessions)
      .set({ archivedAt: null })
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
      .returning(sessionColumns);
    return row ?? null;
  },
  async rename(id: string, userId: string, title: string) {
    const [row] = await db
      .update(sessions)
      .set({ title })
      .where(and(eq(sessions.id, id), eq(sessions.userId, userId)))
      .returning(sessionColumns);
    return row ?? null;
  },
};
