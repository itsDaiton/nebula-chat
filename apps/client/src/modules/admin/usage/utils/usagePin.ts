import type { UsageSeries } from '@/libs/api/generated/model/usageSeries';
import type { UsageParams, UsageRankRow } from '@/modules/admin/usage/types/types';

/** Only a Model or an Agent pins; Run and Other have no detail of their own. */
export const isPinnableKind = (kind: UsageRankRow['kind']) => kind === 'model';

/** A key the series does not list at top level is a member of Other, which is a Model. */
export const isPinnableKey = (series: UsageSeries | undefined, key: string) => {
  const kind = series?.series.find((item) => item.key === key)?.kind;
  return !kind || isPinnableKind(kind);
};

/** A pinned Model means nothing on the Runs tab, and an Agent nothing on the others. */
export const switchDropsPin = (current: UsageParams['metric'], next: UsageParams['metric']) =>
  (next === 'runs') !== (current === 'runs');
