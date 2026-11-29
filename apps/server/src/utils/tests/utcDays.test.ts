import { PgDialect } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import {
  MAX_RANGE_DAYS,
  dayQuery,
  daysOf,
  firstDay,
  inDays,
  lastDay,
  rangeQuery,
  zeroFill,
} from '@server/utils/utcDays';

const NOW = new Date('2026-03-10T15:30:00.000Z');

describe('daysOf', () => {
  it('lists the range ending today, oldest first', () => {
    expect(daysOf('7d', NOW)).toEqual([
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
      '2026-03-09',
      '2026-03-10',
    ]);
  });

  it('shifts the range back by the offset, for the comparison period', () => {
    const previous = daysOf('7d', NOW, 7);

    expect(previous[0]).toBe('2026-02-25');
    expect(previous.at(-1)).toBe('2026-03-03');
  });

  it('counts a day from UTC midnight, not the local clock', () => {
    expect(daysOf('7d', new Date('2026-03-10T23:59:59.999Z')).at(-1)).toBe('2026-03-10');
    expect(daysOf('7d', new Date('2026-03-11T00:00:00.000Z')).at(-1)).toBe('2026-03-11');
  });
});

describe('MAX_RANGE_DAYS', () => {
  it('is the longest range', () => {
    expect(MAX_RANGE_DAYS).toBe(90);
    expect(daysOf('90d', NOW)).toHaveLength(MAX_RANGE_DAYS);
  });
});

describe('rangeQuery', () => {
  it('defaults to 30d and rejects an unknown range', () => {
    expect(rangeQuery.parse(undefined)).toBe('30d');
    expect(rangeQuery.safeParse('5d').success).toBe(false);
  });
});

describe('dayQuery', () => {
  it('accepts an ISO date only', () => {
    expect(dayQuery.safeParse('2026-03-10').success).toBe(true);
    expect(dayQuery.safeParse('2026-03-10T00:00:00Z').success).toBe(false);
  });
});

describe('zeroFill', () => {
  it('keeps the days with a value and zeroes the rest', () => {
    expect(zeroFill(new Map([['2026-03-09', 4]]), ['2026-03-08', '2026-03-09'])).toEqual([0, 4]);
  });
});

describe('inDays', () => {
  it('bounds a column by the first instant of the first day and the day after the last', () => {
    const query = new PgDialect().sqlToQuery(
      inDays(sql.raw('m.created_at'), '2026-03-01', '2026-03-07'),
    );

    expect(query.sql).toBe(
      'm.created_at >= $1::timestamp and m.created_at < ($2::date + 1)::timestamp',
    );
    expect(query.params).toEqual(['2026-03-01', '2026-03-07']);
  });
});

describe('firstDay and lastDay', () => {
  it('read the ends of a day list', () => {
    const days = daysOf('7d', NOW);

    expect(firstDay(days)).toBe('2026-03-04');
    expect(lastDay(days)).toBe('2026-03-10');
  });

  it('are empty for an empty list', () => {
    expect(firstDay([])).toBe('');
    expect(lastDay([])).toBe('');
  });
});
