import { sql } from 'drizzle-orm';
import type { SQLWrapper } from 'drizzle-orm';
import { modelCalls } from '@nebula-chat/db';

type CallColumns = { costUsd: SQLWrapper; ownKey: SQLWrapper };

const modelCallColumns: CallColumns = { costUsd: modelCalls.costUsd, ownKey: modelCalls.ownKey };

// The columns of a raw query's `model_calls`, bare or under a table alias.
export const rawCallColumns = (alias?: string): CallColumns => {
  const prefix = alias ? `${alias}.` : '';
  return { costUsd: sql.raw(`${prefix}cost_usd`), ownKey: sql.raw(`${prefix}own_key`) };
};

// What the Operator's provider keys paid for: an Own-key call is the User's bill, so it never counts. Null with no billable call.
export const operatorSpend = (columns: CallColumns = modelCallColumns) =>
  sql<number | null>`(sum(${columns.costUsd}) filter (where not ${columns.ownKey}))::float8`;

export const operatorCostPerCall = (columns: CallColumns) =>
  sql<number | null>`(avg(${columns.costUsd}) filter (where not ${columns.ownKey}))::float8`;

// What a reply cost whoever paid: every call that made it, Own-key included.
export const messageCost = () => sql<number>`sum(${modelCalls.costUsd})::float8`;
