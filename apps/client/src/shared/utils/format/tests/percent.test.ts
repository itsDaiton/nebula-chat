import { describe, expect, it } from 'vitest';
import { formatPercent, formatPoints } from '@/shared/utils/format/percent';

describe('formatPercent', () => {
  it('takes a ratio', () => {
    expect(formatPercent(0.125)).toBe('12.5%');
    expect(formatPercent(0.5, 0)).toBe('50%');
  });
});

describe('formatPoints', () => {
  it('prints the size of a change in percentage points', () => {
    expect(formatPoints(-0.015)).toBe('1.5 pt');
  });
});
