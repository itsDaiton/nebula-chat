import { describe, expect, it } from 'vitest';
import {
  formatClock,
  formatDuration,
  formatWait,
  formatWaitWords,
} from '@/shared/utils/format/duration';

describe('formatDuration', () => {
  it('uses seconds under a minute and minutes from there', () => {
    expect(formatDuration(800)).toBe('0.8s');
    expect(formatDuration(133_000)).toBe('2m 13s');
  });
});

describe('formatClock', () => {
  it('prints m:ss', () => {
    expect(formatClock(65)).toBe('1:05');
  });
});

describe('formatWait', () => {
  it('is never under a minute and joins hours and minutes', () => {
    expect(formatWait(1_000)).toBe('1m');
    expect(formatWait(11 * 60_000)).toBe('11m');
    expect(formatWait(65 * 60_000)).toBe('1h 5m');
    expect(formatWait(120 * 60_000)).toBe('2h');
  });
});

describe('formatWaitWords', () => {
  it('spells minutes and whole hours', () => {
    expect(formatWaitWords(300)).toBe('5 minutes');
    expect(formatWaitWords(900)).toBe('15 minutes');
    expect(formatWaitWords(3600)).toBe('1 hour');
    expect(formatWaitWords(14400)).toBe('4 hours');
  });
});
