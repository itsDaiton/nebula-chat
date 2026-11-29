import { and, gte, lt, eq, sql } from 'drizzle-orm';
import { modelCalls } from '@nebula-chat/db';
import { db } from '@server/db';
import { operatorSpend } from '@server/modules/modelCall/modelCall.spend';

export const modelCallRepository: {
  /** Estimated USD of a User's Operator-key Model calls in `[from, to)`; Own-key calls and purged rows never count. */
  sumCostUsd: (userId: string, from: Date, to: Date) => Promise<number>;
} = {
  async sumCostUsd(userId, from, to) {
    const [row] = await db
      .select({ total: sql<number>`coalesce(${operatorSpend()}, 0)` })
      .from(modelCalls)
      .where(
        and(
          eq(modelCalls.userId, userId),
          gte(modelCalls.createdAt, from),
          lt(modelCalls.createdAt, to),
        ),
      );
    return row?.total ?? 0;
  },
};
