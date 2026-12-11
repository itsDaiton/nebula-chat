import type { UsageParams, UsageSearch } from '@/modules/admin/usage/types/types';

export const resolveUsageSearch = (search: UsageSearch): UsageParams => ({
  metric: search.metric ?? 'prompts',
  range: search.range ?? '30d',
  view: search.view ?? 'volume',
  models: search.models?.length ? search.models : undefined,
  audience: search.audience ?? 'all',
  pinned: search.pinned,
});
