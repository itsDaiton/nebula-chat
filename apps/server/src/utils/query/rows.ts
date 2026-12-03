import type { SQL } from 'drizzle-orm';
import { db } from '@server/db';

/** Runs a raw query and returns its rows, typed by the caller. */
export const rowsOf = async <Row extends Record<string, unknown>>(query: SQL) => {
  const { rows } = await db.execute<Row>(query);
  return rows;
};
