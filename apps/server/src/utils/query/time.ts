import { and, gte, lt } from 'drizzle-orm';
import type { SQLWrapper } from 'drizzle-orm';
import { z } from 'zod';

export const isoTimeQuery = z.iso.datetime().transform((iso) => new Date(iso));

// `from` is inclusive, `to` exclusive.
export const inTimeRange = (column: SQLWrapper, from?: Date, to?: Date) =>
  and(from ? gte(column, from) : undefined, to ? lt(column, to) : undefined);
