import { sql } from 'drizzle-orm';
import type { AnyColumn } from 'drizzle-orm';

/** A check-constraint condition that `column` holds one of `values`, so the SQL cannot drift from the const it lists. */
export const oneOf = (column: AnyColumn, values: readonly string[]) => {
  if (values.some((value) => value.includes("'"))) {
    throw new Error('oneOf values are written into SQL and must not contain a quote');
  }
  const list = values.map((value) => `'${value}'`).join(', ');
  return sql`${column} in (${sql.raw(list)})`;
};
