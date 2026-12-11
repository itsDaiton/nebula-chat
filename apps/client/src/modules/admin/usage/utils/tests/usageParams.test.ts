import { describe, expect, it } from 'vitest';
import { resolveUsageSearch } from '@/modules/admin/usage/utils/usageParams';

describe('resolveUsageSearch', () => {
  it('falls back to 30 days of Prompts as a volume for everyone', () => {
    expect(resolveUsageSearch({})).toEqual({
      metric: 'prompts',
      range: '30d',
      view: 'volume',
      models: undefined,
      audience: 'all',
      pinned: undefined,
    });
  });

  it('treats an empty Model filter as none', () => {
    expect(resolveUsageSearch({ models: [] }).models).toBeUndefined();
  });

  it('reads the Runs metric from the URL', () => {
    expect(resolveUsageSearch({ metric: 'runs' }).metric).toBe('runs');
  });
});
