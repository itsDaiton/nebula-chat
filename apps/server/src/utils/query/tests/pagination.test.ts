import { PgDialect } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { keysetAfter, pageSchema, slicePage } from '@server/utils/query/pagination';
import { z } from 'zod';

const ID_A = '3b3d9780-0986-47cb-b5a7-2c497950aa14';
const ID_B = 'f621b1b9-abe2-4224-bef4-360fc36aa551';

describe('slicePage', () => {
  it('drops the extra row and points the cursor at the last kept one', () => {
    expect(slicePage([{ id: ID_A }, { id: ID_B }, { id: 'x' }], 2)).toEqual({
      items: [{ id: ID_A }, { id: ID_B }],
      hasMore: true,
      nextCursor: ID_B,
    });
  });

  it('has no cursor on the last page', () => {
    expect(slicePage([{ id: ID_A }], 2)).toEqual({
      items: [{ id: ID_A }],
      hasMore: false,
      nextCursor: null,
    });
  });
});

describe('keysetAfter', () => {
  const render = (order: 'asc' | 'desc') =>
    new PgDialect().sqlToQuery(keysetAfter(order, [sql`a`, sql`b`], sql`select 1, 2`)).sql;

  it('compares forward for ascending order', () => {
    expect(render('asc')).toBe('(a, b) > (select 1, 2)');
  });

  it('compares backward for descending order', () => {
    expect(render('desc')).toBe('(a, b) < (select 1, 2)');
  });
});

describe('pageSchema', () => {
  const schema = pageSchema('ThingPage', 'things', z.object({ id: z.uuid() }), {
    extra: { total: z.int() },
  });

  it('accepts a page with its extra field', () => {
    expect(
      schema.safeParse({ things: [{ id: ID_A }], nextCursor: null, total: 1, hasMore: false })
        .success,
    ).toBe(true);
  });

  it('rejects a page longer than the maximum limit', () => {
    const things = Array.from({ length: 101 }, () => ({ id: ID_A }));

    expect(schema.safeParse({ things, nextCursor: null, total: 1, hasMore: false }).success).toBe(
      false,
    );
  });
});
