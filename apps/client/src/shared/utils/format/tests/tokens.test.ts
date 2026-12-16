import { describe, expect, it } from 'vitest';
import { formatCompactTokens } from '@/shared/utils/format/tokens';

describe('formatCompactTokens', () => {
  it('uses K and M with one decimal that is dropped when zero', () => {
    expect(formatCompactTokens(999)).toBe('999');
    expect(formatCompactTokens(1200)).toBe('1.2K');
    expect(formatCompactTokens(128000)).toBe('128K');
    expect(formatCompactTokens(1047576)).toBe('1M');
    expect(formatCompactTokens(1250000)).toBe('1.3M');
  });
});
