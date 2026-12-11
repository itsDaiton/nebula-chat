import { describe, expect, it } from 'vitest';
import type { UsageSeries } from '@/libs/api/generated/model/usageSeries';
import {
  isPinnableKey,
  isPinnableKind,
  switchDropsPin,
} from '@/modules/admin/usage/utils/usagePin';

const series: UsageSeries = {
  metric: 'prompts',
  range: '7d',
  days: ['2026-10-01'],
  series: [
    { key: 'run', kind: 'run', total: 1, values: [1], members: [] },
    { key: 'gpt-4o', kind: 'model', total: 1, values: [1], members: [] },
    {
      key: 'other',
      kind: 'other',
      total: 1,
      values: [1],
      members: [{ key: 'gpt-5', total: 1, values: [1] }],
    },
  ],
};

describe('usagePin', () => {
  it('pins only Models', () => {
    expect(isPinnableKind('model')).toBe(true);
    expect(isPinnableKind('run')).toBe(false);
    expect(isPinnableKind('other')).toBe(false);
  });

  it('refuses Run and Other, accepts a Model and a member of Other', () => {
    expect(isPinnableKey(series, 'gpt-4o')).toBe(true);
    expect(isPinnableKey(series, 'gpt-5')).toBe(true);
    expect(isPinnableKey(series, 'run')).toBe(false);
    expect(isPinnableKey(series, 'other')).toBe(false);
  });

  it('drops the pin only when a switch crosses the Runs tab', () => {
    expect(switchDropsPin('prompts', 'runs')).toBe(true);
    expect(switchDropsPin('runs', 'tokens')).toBe(true);
    expect(switchDropsPin('prompts', 'tokens')).toBe(false);
  });
});
