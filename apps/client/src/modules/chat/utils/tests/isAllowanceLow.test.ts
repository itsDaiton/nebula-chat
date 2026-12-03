import { describe, expect, it } from 'vitest';
import { isAllowanceLow } from '@/modules/chat/utils/isAllowanceLow';

describe('isAllowanceLow', () => {
  it.each([
    [3, 10],
    [1, 10],
    [0, 10],
    [30, 100],
  ])('is low with %i of %i left', (remaining, limit) => {
    expect(isAllowanceLow(remaining, limit)).toBe(true);
  });

  it.each([
    [4, 10],
    [10, 10],
    [31, 100],
  ])('is not low with %i of %i left', (remaining, limit) => {
    expect(isAllowanceLow(remaining, limit)).toBe(false);
  });

  it('warns at one message left even when 30% of the limit rounds down to zero', () => {
    expect(isAllowanceLow(1, 3)).toBe(true);
    expect(isAllowanceLow(2, 3)).toBe(false);
  });
});
