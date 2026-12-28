import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import { users } from '@nebula-chat/db';
import type { DbClient } from '@nebula-chat/db';
import { markEmailVerified } from '../markEmailVerified';

/** A chainable fake of Drizzle's `update(table).set(values).where(condition)`. */
const makeDb = () => {
  const where = vi.fn<(condition: SQL) => Promise<void>>().mockResolvedValue();
  const set = vi.fn(() => ({ where }));
  const update = vi.fn(() => ({ set }));
  return { db: { update } as unknown as DbClient, update, set, where };
};

describe('markEmailVerified', () => {
  it("marks that user's email verified, and nobody else's", async () => {
    const { db, update, set, where } = makeDb();

    await markEmailVerified(db, 'user-1');

    expect(update).toHaveBeenCalledWith(users);
    expect(set).toHaveBeenCalledWith({ emailVerified: true });
    expect(new PgDialect().sqlToQuery(where.mock.calls[0]![0])).toMatchObject({
      sql: '"users"."id" = $1',
      params: ['user-1'],
    });
  });
});
