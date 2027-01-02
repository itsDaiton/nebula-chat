import { asc, desc, sql } from 'drizzle-orm';
import type { SQL, SQLWrapper } from 'drizzle-orm';
import { z } from 'zod';
import { paginationConfig } from '@server/config/pagination.config';

export type Order = 'asc' | 'desc';

export const directionOf = (order: Order) => (order === 'asc' ? asc : desc);

// A row-value compare against the cursor row, so no timestamp is rounded to milliseconds on the way through JS.
export const keysetAfter = (order: Order, keys: SQLWrapper[], cursorRow: SQL) => {
  const columns = sql.join(keys, sql.raw(', '));
  return sql`(${columns}) ${sql.raw(order === 'asc' ? '>' : '<')} (${cursorRow})`;
};

// A repository selects `limit + 1` rows; the extra one only says whether another page follows.
export const slicePage = <T extends { id: string }>(rows: T[], limit: number) => {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, -1) : rows;
  return { items, hasMore, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
};

export const pageSchema = <
  K extends string,
  I extends z.ZodType,
  E extends z.ZodRawShape = Record<never, never>,
>(
  id: string,
  key: K,
  item: I,
  options: { extra?: E; itemsDescription?: string } = {},
) => {
  const items = z.array(item).max(paginationConfig.maxLimit);
  return z
    .object({
      [key]: options.itemsDescription ? items.describe(options.itemsDescription) : items,
      nextCursor: z.uuid().nullable(),
      ...options.extra,
      hasMore: z.boolean(),
    } as { [P in K]: z.ZodArray<I> } & { nextCursor: z.ZodNullable<z.ZodUUID> } & E & {
        hasMore: z.ZodBoolean;
      })
    .meta({ id });
};
