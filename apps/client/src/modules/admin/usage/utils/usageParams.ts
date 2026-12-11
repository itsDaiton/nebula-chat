import { ADMIN_DEFAULT_RANGE } from '@/modules/admin/shared/utils/adminDefaults';
import type { UsageParams, UsageSearch } from '@/modules/admin/usage/types/types';

/** The tab the Model usage page opens on. */
export const USAGE_DEFAULT_TAB = 'prompts';

export const resolveUsageSearch = (search: UsageSearch): UsageParams => ({
  metric: search.metric ?? USAGE_DEFAULT_TAB,
  range: search.range ?? ADMIN_DEFAULT_RANGE,
  view: search.view ?? 'volume',
  models: search.models?.length ? search.models : undefined,
  audience: search.audience ?? 'all',
  pinned: search.pinned,
});
