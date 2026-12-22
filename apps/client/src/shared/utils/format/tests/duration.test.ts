import { describe, expect, it } from 'vitest';
import { formatClock, formatDuration } from '@/shared/utils/format/duration';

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
