import {
  eq,
  gt,
  desc,
  and,
  inArray,
  isNotNull,
  notExists,
  sql,
  getTableColumns,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { RUN_END_STATUSES } from '@nebula-chat/contracts';
import { messages, modelCalls, runs, sessions, onlyRow } from '@nebula-chat/db';
import type { DbTransaction } from '@nebula-chat/db';
import { paginationConfig } from '@server/config/pagination.config';
import { db } from '@server/db';
import { whenDefined } from '@server/utils/query/whenDefined';
import { messageCost } from '@server/modules/modelCall/modelCall.spend';
import type {
  CreateMessageDTO,
  MessageIdParams,
  MessageRow,
  MessageWithMetaRow,
} from '@server/modules/message/message.types';

// A Direct reply's call links to its Message; a Run's calls sum under the Run. Both joins stay in the one query.
const directCall = alias(modelCalls, 'direct_call');

// A Run that failed, or was cancelled before it wrote anything, leaves no Message to name it, so its prompt does.
const unansweredRunId = () => {
  const promptRun = alias(runs, 'prompt_run');
  const endedRun = alias(runs, 'ended_run');
  const reply = alias(messages, 'reply');
  // The newest, since a regeneration starts another; an answer to a Clarifying question names the Run it resumed instead.
  const newestRun = db
    .select({ id: promptRun.id })
    .from(promptRun)
    .where(eq(promptRun.messageId, messages.id))
    .orderBy(desc(promptRun.createdAt))
    .limit(1);
  const laterReply = db
    .select({ one: sql`1` })
    .from(reply)
    .where(
      and(
        eq(reply.runId, endedRun.id),
        eq(reply.role, 'assistant'),
        gt(reply.createdAt, messages.createdAt),
      ),
    );
  const ended = db
    .select({ id: sql`${endedRun}.${sql.identifier('id')}` })
    .from(endedRun)
    .where(
      and(
        eq(endedRun.id, sql`coalesce(${newestRun}, ${messages.runId})`),
        inArray(endedRun.status, [...RUN_END_STATUSES]),
        notExists(laterReply),
      ),
    );
  return sql<string | null>`case when ${messages.role} = 'user' then ${ended} end`;
};

const messageMeta = (userId: string) => {
  const runCost = db
    .select({
      runId: modelCalls.runId,
      costUsd: messageCost().as('cost_usd'),
    })
    .from(modelCalls)
    .where(and(eq(modelCalls.userId, userId), isNotNull(modelCalls.runId)))
    .groupBy(modelCalls.runId)
    .as('run_cost');
  return {
    runCost,
    columns: {
      ...getTableColumns(messages),
      model: sql<string | null>`${directCall.model}`,
      // Qualified by hand: Drizzle renders a sub-select field bare, which `direct_call.cost_usd` makes ambiguous.
      estimatedCostUsd: sql<
        number | null
      >`coalesce(${directCall.costUsd}, ${sql.identifier('run_cost')}.${sql.identifier('cost_usd')})`,
      contextTokens: sql<
        number | null
      >`${directCall.inputTokens} + ${directCall.cachedInputTokens}`,
      contextMessages: sql<number | null>`${directCall.contextMessages}`,
      unansweredRunId: unansweredRunId(),
    },
  };
};

export const messageRepository: {
  findById: (params: MessageIdParams, userId: string) => Promise<MessageWithMetaRow | null>;
  findAll: (
    userId: string,
    order: 'asc' | 'desc',
    sessionId?: string,
  ) => Promise<MessageWithMetaRow[]>;
  createTx: (tx: DbTransaction, data: CreateMessageDTO & { runId?: string }) => Promise<MessageRow>;
  countPromptsByOwner: (userId: string) => Promise<number>;
  findLatestPromptTx: (
    tx: DbTransaction,
    sessionId: string,
  ) => Promise<Pick<MessageRow, 'id' | 'content' | 'createdAt'> | null>;
  countRegenerationTx: (tx: DbTransaction, messageId: string) => Promise<void>;
  deleteRepliesSinceTx: (tx: DbTransaction, sessionId: string, since: Date) => Promise<void>;
} = {
  // Reads are owner-scoped through the message's session (ADR-0010 §2): another user's message reads as absent.
  async findById({ messageId }: MessageIdParams, userId: string) {
    const { runCost, columns } = messageMeta(userId);
    const [row] = await db
      .select(columns)
      .from(messages)
      .innerJoin(sessions, eq(messages.sessionId, sessions.id))
      .leftJoin(directCall, eq(directCall.messageId, messages.id))
      .leftJoin(runCost, eq(runCost.runId, messages.runId))
      .where(and(eq(messages.id, messageId), eq(sessions.userId, userId)));
    return row ?? null;
  },
  // Narrowing to one session stays inside the owner join. Past the bound the newest are kept, whatever the order.
  async findAll(userId: string, order: 'asc' | 'desc', sessionId?: string) {
    const { runCost, columns } = messageMeta(userId);
    const rows = await db
      .select(columns)
      .from(messages)
      .innerJoin(sessions, eq(messages.sessionId, sessions.id))
      .leftJoin(directCall, eq(directCall.messageId, messages.id))
      .leftJoin(runCost, eq(runCost.runId, messages.runId))
      .where(
        and(
          eq(sessions.userId, userId),
          whenDefined(sessionId, (id) => eq(messages.sessionId, id)),
        ),
      )
      .orderBy(desc(messages.createdAt))
      .limit(paginationConfig.maxMessages);
    return order === 'asc' ? rows.reverse() : rows;
  },
  async createTx(tx: DbTransaction, data: CreateMessageDTO & { runId?: string }) {
    const { sessionId, content, role, tokenCount, runId } = data;
    return onlyRow(
      await tx
        .insert(messages)
        .values({ sessionId, content, role, tokenCount: tokenCount ?? null, runId: runId ?? null })
        .returning(),
    );
  },
  async countPromptsByOwner(userId: string) {
    // Message allowance (ADR-0010 §4): the owner's live `user` Messages and their regenerations, joined through their Sessions.
    const [row] = await db
      .select({
        value: sql`count(*) + coalesce(sum(${messages.regenerations}), 0)`.mapWith(Number),
      })
      .from(messages)
      .innerJoin(sessions, eq(messages.sessionId, sessions.id))
      .where(and(eq(sessions.userId, userId), eq(messages.role, 'user')));
    return row?.value ?? 0;
  },
  async findLatestPromptTx(tx, sessionId) {
    const [row] = await tx
      .select({ id: messages.id, content: messages.content, createdAt: messages.createdAt })
      .from(messages)
      .where(and(eq(messages.sessionId, sessionId), eq(messages.role, 'user')))
      .orderBy(desc(messages.createdAt))
      .limit(1);
    return row ?? null;
  },
  async countRegenerationTx(tx, messageId) {
    await tx
      .update(messages)
      .set({ regenerations: sql`${messages.regenerations} + 1` })
      .where(eq(messages.id, messageId));
  },
  async deleteRepliesSinceTx(tx, sessionId, since) {
    await tx
      .delete(messages)
      .where(
        and(
          eq(messages.sessionId, sessionId),
          eq(messages.role, 'assistant'),
          gt(messages.createdAt, since),
        ),
      );
  },
};
