import { describe, expect, it } from 'vitest';
import { formatMetric, formatSeriesValue } from '@/modules/admin/usage/utils/usageFormat';

describe('usage formatting', () => {
  it('formats a value by metric', () => {
    expect(formatMetric('prompts', 18240)).toBe('18,240');
    expect(formatMetric('spend', 1)).toBe('$1.00');
    expect(formatMetric('tokens', 12_300)).toBe('12.3K');
  });

  it('shows Volume raw and Share as a percent of the day', () => {
    expect(formatSeriesValue('tokens', 'volume', 2_000_000)).toBe('2M');
    expect(formatSeriesValue('tokens', 'share', 62.5)).toBe('62.5%');
  });
});
