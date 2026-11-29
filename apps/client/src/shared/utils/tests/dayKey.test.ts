import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isAfterUtcToday,
  localDayKey,
  startOfDay,
  startOfNextDay,
  toDateKey,
  todayKey,
} from '@/shared/utils/dayKey';

// 20:00 on 29 Nov in Los Angeles is already 30 Nov in UTC, the way the server counts days.
const LATE_EVENING_IN_LA = '2026-11-30T04:00:00Z';

beforeEach(() => {
  vi.stubEnv('TZ', 'America/Los_Angeles');
  vi.useFakeTimers();
  vi.setSystemTime(new Date(LATE_EVENING_IN_LA));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('day keys', () => {
  it('name the UTC day of an instant and the local day of a calendar cell', () => {
    expect(toDateKey(new Date(LATE_EVENING_IN_LA))).toBe('2026-11-30');
    expect(todayKey()).toBe('2026-11-30');
    expect(localDayKey(new Date(2026, 10, 29))).toBe('2026-11-29');
  });

  it('bound a chosen day for the API, the end exclusive', () => {
    expect(startOfDay('2026-11-30')).toBe('2026-11-30T00:00:00Z');
    expect(startOfNextDay('2026-11-30')).toBe('2026-12-01T00:00:00Z');
    expect(startOfNextDay('2026-12-31')).toBe('2027-01-01T00:00:00Z');
  });
});

describe('isAfterUtcToday', () => {
  it('judges a calendar day by the UTC day the server will end the ban on', () => {
    expect(isAfterUtcToday(new Date(2026, 10, 29))).toBe(false);
    expect(isAfterUtcToday(new Date(2026, 10, 30))).toBe(false);
    expect(isAfterUtcToday(new Date(2026, 11, 1))).toBe(true);
  });
});
