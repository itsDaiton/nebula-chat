import { and, eq, inArray, isNotNull, sql, type SQL } from 'drizzle-orm';
import type { RunStatus } from '@nebula-chat/contracts';
import { modelCalls, runs, sessions, steps, users } from '@nebula-chat/db';
import { db } from '@server/db';
import type { RunFilters } from '@server/modules/admin/runs/runs.types';
import { operatorSpend } from '@server/modules/modelCall/modelCall.spend';
import { directionOf, keysetAfter, slicePage } from '@server/utils/query/pagination';
import { inTimeRange } from '@server/utils/query/time';

// Steps and Model calls are summed in their own derived tables before the join, so neither multiplies the other.
// A Run's sort value is never null (a missing duration or cost is -1), so the cursor row compare stays total.
const runRows = (name: string, sortBy: RunFilters['sortBy']) => {
  const stepCounts = db
    .select({ runId: steps.runId, stepCount: sql<number>`count(*)::int`.as('steps_total') })
    .from(steps)
    .groupBy(steps.runId)
    .as(`${name}_step_counts`);
  const costs = db
    .select({
      runId: modelCalls.runId,
      costUsd: operatorSpend().as('calls_cost'),
    })
    .from(modelCalls)
    .where(isNotNull(modelCalls.runId))
    .groupBy(modelCalls.runId)
    .as(`${name}_costs`);
  const startedAt = sql`coalesce(${runs.startedAt}, ${runs.createdAt})`;
  // Null while the Run is in flight, which `mapWith` alone would drop from the type.
  const finishedAt: SQL<Date | null> = sql`${runs.finishedAt}`.mapWith(runs.finishedAt);
  const sortValues = {
    startedAt,
    duration: sql`coalesce(extract(epoch from (${runs.finishedAt} - ${startedAt})) * 1000, -1)`,
    tokens: sql`${runs.tokensUsed}`,
    cost: sql`coalesce(${costs.costUsd}, -1)`,
  };
  return db
    .select({
      id: sql<string>`${runs.id}`.as('id'),
      status: sql<RunStatus>`${runs.status}`.as('status'),
      userId: sql<string>`${runs.userId}`.as('user_id'),
      startedAt: sql<Date>`${startedAt}`.mapWith(runs.createdAt).as('started_at'),
      finishedAt: finishedAt.as('finished_at'),
      stepCount: sql<number>`coalesce(${stepCounts.stepCount}, 0)`.as('step_count'),
      tokensUsed: sql<number>`${runs.tokensUsed}`.as('tokens_used'),
      tokenBudget: sql<number | null>`${runs.tokenBudget}`.as('token_budget'),
      costUsd: sql<number | null>`${costs.costUsd}`.as('cost_usd'),
      ownerName: sql<string>`${users.name}`.as('owner_name'),
      sessionId: sql<string>`${sessions.id}`.as('session_id'),
      sessionTitle: sql<string>`${sessions.title}`.as('session_title'),
      sortValue: sql`${sortValues[sortBy]}`.as('sort_value'),
    })
    .from(runs)
    .innerJoin(users, eq(users.id, runs.userId))
    .innerJoin(sessions, eq(sessions.id, runs.sessionId))
    .leftJoin(stepCounts, eq(stepCounts.runId, runs.id))
    .leftJoin(costs, eq(costs.runId, runs.id))
    .as(name);
};

export const adminRunsRepository = {
  // Listing is not a content read, so it is not audited; the owner's email is never selected.
  async listRuns(filters: RunFilters, limit: number, cursor?: string) {
    const base = runRows('runs_base', filters.sortBy);
    let cursorFilter;
    if (cursor) {
      const cursorBase = runRows('runs_cursor', filters.sortBy);
      cursorFilter = keysetAfter(
        filters.order,
        [base.sortValue, base.id],
        sql`select ${cursorBase.sortValue}, ${cursorBase.id} from ${cursorBase} where ${cursorBase.id} = ${cursor}`,
      );
    }

    const direction = directionOf(filters.order);
    const rows = await db
      .select()
      .from(base)
      .where(
        and(
          filters.status ? inArray(base.status, filters.status) : undefined,
          filters.userId ? eq(base.userId, filters.userId) : undefined,
          inTimeRange(base.startedAt, filters.from, filters.to),
          cursorFilter,
        ),
      )
      .orderBy(direction(base.sortValue), direction(base.id))
      .limit(limit + 1);

    const { items, nextCursor, hasMore } = slicePage(rows, limit);
    const page = items.map((row) => ({
      id: row.id,
      status: row.status,
      startedAt: row.startedAt,
      finishedAt: row.finishedAt,
      stepCount: row.stepCount,
      tokensUsed: row.tokensUsed,
      tokenBudget: row.tokenBudget,
      costUsd: row.costUsd,
      owner: { id: row.userId, name: row.ownerName },
      session: { id: row.sessionId, title: row.sessionTitle },
    }));

    return { runs: page, nextCursor, hasMore };
  },
};
