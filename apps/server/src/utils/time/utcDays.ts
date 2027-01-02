import { sql } from 'drizzle-orm';
import type { SQLWrapper } from 'drizzle-orm';
import { z } from 'zod';

const DAY_MS = 86_400_000;

export const RANGES = ['7d', '14d', '30d', '90d'] as const;

type DayRange = (typeof RANGES)[number];

const rangeLength = (range: DayRange) => Number.parseInt(range, 10);

export const MAX_RANGE_DAYS = Math.max(...RANGES.map(rangeLength));

export const rangeQuery = z
  .enum(RANGES)
  .default('30d')
  .describe('How many UTC days back, today included; the period before it is the comparison');

export const dayQuery = z.iso.date().describe('The UTC day, `YYYY-MM-DD`');

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// The range's UTC days ending `offset` days before today, oldest first.
export const daysOf = (range: DayRange, now: Date, offset = 0) => {
  const length = rangeLength(range);
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  return Array.from({ length }, (_, i) => dayOf(today - (offset + length - 1 - i) * DAY_MS));
};

export const firstDay = (days: string[]) => days[0] ?? '';

export const lastDay = (days: string[]) => days.at(-1) ?? '';

// One value per day, zero where the map has none.
export const zeroFill = (perDay: Map<string, number>, days: string[]) =>
  days.map((day) => perDay.get(day) ?? 0);

// Days are UTC `YYYY-MM-DD`, both ends inclusive; the timestamp columns hold UTC.
export const inDays = (column: SQLWrapper, from: string, to: string) =>
  sql`${column} >= ${from}::timestamp and ${column} < (${to}::date + 1)::timestamp`;
