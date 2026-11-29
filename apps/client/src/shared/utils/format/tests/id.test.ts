import { describe, expect, it } from 'vitest';
import { formatShortId } from '@/shared/utils/format/id';

describe('formatShortId', () => {
  it('keeps the first eight characters', () => {
    expect(formatShortId('8f14e45f-ceea-4670-a1d1-5b6c3d9a0e12')).toBe('8f14e45f');
    expect(formatShortId('abc')).toBe('abc');
  });
});
