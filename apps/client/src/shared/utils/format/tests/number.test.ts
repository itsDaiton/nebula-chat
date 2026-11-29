import { describe, expect, it } from 'vitest';
import { formatCount, formatFixed } from '@/shared/utils/format/number';

describe('formatCount', () => {
  it('groups thousands and rounds to a whole number by default', () => {
    expect(formatCount(1234567)).toBe('1,234,567');
    expect(formatCount(2.6)).toBe('3');
  });

  it('keeps up to the asked decimals and drops trailing zeros', () => {
    expect(formatCount(12.34, 1)).toBe('12.3');
    expect(formatCount(12, 1)).toBe('12');
  });
});

describe('formatFixed', () => {
  it('prints exactly the asked decimals', () => {
    expect(formatFixed(2.5, 2)).toBe('2.50');
  });
});
