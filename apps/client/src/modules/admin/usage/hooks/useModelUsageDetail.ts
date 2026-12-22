import { useQuery } from '@tanstack/react-query';
import { getGetModelUsageDetailQueryOptions } from '@/libs/api/generated/admin/admin';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import type { UsageModelParams } from '@/modules/admin/usage/types/types';
import { highlightedKey } from '@/modules/admin/usage/utils/usageData';

/** The pinned (else top) Model's usage on the hovered day; `model` is empty while the series names none. */
export const useModelUsageDetail = (params: UsageModelParams) => {
  const { data: series, isPending } = useUsageSeries(params);
  const { day } = useHoveredDay(series?.days);
  const model = (series && highlightedKey(series, params.pinned)) ?? '';
  const { range, audience } = params;
  const { data, isError, isLoading } = useQuery({
    ...getGetModelUsageDetailQueryOptions({ model, day: day ?? '', range, audience }),
    enabled: model !== '' && day !== null,
    meta: { inlineError: true },
  });

  return { model, day, data, isError, isLoading: isPending || isLoading };
};
