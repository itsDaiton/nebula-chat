import type { GetModelUsageSeriesMetric } from '@/libs/api/generated/model/getModelUsageSeriesMetric';
import type { UsageView } from '@/modules/admin/usage/types/types';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import { formatCompactTokens } from '@/shared/utils/format/tokens';

export const formatMetric = (metric: GetModelUsageSeriesMetric, value: number) => {
  if (metric === 'tokens') return formatCompactTokens(value);
  if (metric === 'spend') return formatUsd(value);
  return formatCount(value);
};

/** A series value as the chart and list show it: raw in Volume, a percent of the day in Share (stored 0 to 100). */
export const formatSeriesValue = (
  metric: GetModelUsageSeriesMetric,
  view: UsageView,
  value: number,
) => (view === 'share' ? formatPercent(value / 100) : formatMetric(metric, value));
