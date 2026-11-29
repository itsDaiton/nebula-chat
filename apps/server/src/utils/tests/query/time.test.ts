import { PgDialect } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { inTimeRange, isoTimeQuery } from '@server/utils/query/time';

describe('isoTimeQuery', () => {
  it('parses an ISO time to a Date', () => {
    expect(isoTimeQuery.parse('2026-01-02T03:04:05.000Z')).toEqual(
      new Date('2026-01-02T03:04:05.000Z'),
    );
  });

  it('rejects a bare date', () => {
    expect(isoTimeQuery.safeParse('2026-01-02').success).toBe(false);
  });
});

describe('inTimeRange', () => {
  const render = (from?: Date, to?: Date) => {
    const condition = inTimeRange(sql`t`, from, to);
    return condition ? new PgDialect().sqlToQuery(condition).sql : undefined;
  };

  it('is inclusive at the start and exclusive at the end', () => {
    expect(render(new Date(0), new Date(1))).toBe('(t >= $1 and t < $2)');
  });

  it('has no condition without bounds', () => {
    expect(render()).toBeUndefined();
  });
});
