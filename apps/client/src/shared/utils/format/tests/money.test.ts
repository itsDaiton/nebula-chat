import { describe, expect, it } from 'vitest';
import { formatUsd } from '@/shared/utils/format/money';

describe('formatUsd', () => {
  it('prints cents, and four decimals under a cent', () => {
    expect(formatUsd(1.2)).toBe('$1.20');
    expect(formatUsd(0.0012)).toBe('$0.0012');
  });

  it('prints zero as $0.00', () => {
    expect(formatUsd(0)).toBe('$0.00');
  });
});
