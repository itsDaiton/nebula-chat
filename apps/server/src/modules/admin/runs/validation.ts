import { RUN_STATUSES } from '@nebula-chat/contracts';
import { z } from 'zod';
import { isoDateTimeSchema } from '@server/utils/time/isoDate';
import { pageSchema } from '@server/utils/query/pagination';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';
import { orderQuery } from '@server/utils/query/order';
import { repeatedQuery } from '@server/utils/query/repeated';
import { isoTimeQuery } from '@server/utils/query/time';

const RUN_SORTS = ['startedAt', 'duration', 'tokens', 'cost'] as const;

export const listRunsQuerySchema = z.object({
  status: repeatedQuery(z.enum(RUN_STATUSES), RUN_STATUSES.length).describe(
    'Only Runs in one of these statuses, as a repeated key; without it every status',
  ),
  userId: z.uuid().optional().describe('Only Runs this User owns'),
  from: isoTimeQuery.optional().describe('Only Runs started at or after this time'),
  to: isoTimeQuery.optional().describe('Only Runs started before this time'),
  sortBy: z
    .enum(RUN_SORTS)
    .default('startedAt')
    .describe('A Run without a duration or cost sorts as the lowest value'),
  order: orderQuery(),
  limit: limitQuery('Runs'),
  cursor: cursorQuery(),
});

export const adminRunListPageSchema = pageSchema(
  'AdminRunListPage',
  'runs',
  z
    .object({
      id: z.uuid(),
      status: z.enum(RUN_STATUSES),
      startedAt: isoDateTimeSchema.describe('When it started; when it was queued if it has not'),
      durationMs: z
        .number()
        .int()
        .nullable()
        .describe('`null` while the Run is queued, running or waiting'),
      stepCount: z.number().int(),
      tokensUsed: z.number().int(),
      tokenBudget: z.number().int().nullable().describe('The Run budget; `null` when unset'),
      costUsd: z
        .number()
        .nullable()
        .describe('Estimated USD from the Model call ledger; `null` with no billable calls'),
      owner: z.object({ id: z.uuid(), name: z.string() }),
      session: z.object({ id: z.uuid(), title: z.string() }),
    })
    .meta({ id: 'AdminRunListItem' }),
);
