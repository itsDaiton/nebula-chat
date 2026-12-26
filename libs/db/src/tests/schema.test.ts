import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from '../schema';

// better-auth's small tables: one lookup per User deleted, never one per Message or Step.
const LOOKED_UP_ONCE_PER_USER = ['session.user_id', 'account.user_id', 'device_code.user_id'];

const tables = Object.values(schema).filter((value) => value instanceof PgTable);

const leadingColumn = (columns: readonly unknown[]) => {
  const [first] = columns;
  return typeof first === 'object' && first !== null && 'name' in first ? first.name : undefined;
};

const unindexedForeignKeys = tables.flatMap((table) => {
  const { name, foreignKeys, indexes, uniqueConstraints } = getTableConfig(table);
  const leading = new Set([
    ...indexes.map((index) => leadingColumn(index.config.columns)),
    ...uniqueConstraints.map((constraint) => leadingColumn(constraint.columns)),
  ]);
  return foreignKeys
    .map((key) => leadingColumn(key.reference().columns))
    .filter((column) => !leading.has(column))
    .map((column) => `${name}.${String(column)}`);
});

describe('foreign keys', () => {
  it('have an index, so the Purge never scans a table per deleted row', () => {
    expect(unindexedForeignKeys.sort()).toEqual([...LOOKED_UP_ONCE_PER_USER].sort());
  });
});
