import { describe, expect, it } from 'vitest';
import { DASH, orDash } from '@/shared/utils/format/dash';

describe('orDash', () => {
  it('keeps a value and dashes an absent or empty one', () => {
    expect(orDash('abc')).toBe('abc');
    expect(orDash(null)).toBe(DASH);
    expect(orDash(undefined)).toBe(DASH);
    expect(orDash('')).toBe(DASH);
  });

  it('formats a present value, including zero', () => {
    expect(orDash(0, (value) => `${value} tokens`)).toBe('0 tokens');
    expect(orDash<number>(null, (value) => `${value} tokens`)).toBe(DASH);
  });
});
