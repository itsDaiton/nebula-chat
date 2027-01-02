import { z } from 'zod';
import { GetModelUsageSeriesAudience } from '@/libs/api/generated/model/getModelUsageSeriesAudience';
import { GetModelUsageSeriesMetric } from '@/libs/api/generated/model/getModelUsageSeriesMetric';
import { GetModelUsageSeriesRange } from '@/libs/api/generated/model/getModelUsageSeriesRange';
import { optionalSearchEnum, optionalSearchText } from '@/routing/searchParams';

/** The metric tabs: the API's metrics, plus the Runs tab, which reads its own endpoint. */
export const USAGE_TABS = [...Object.values(GetModelUsageSeriesMetric), 'runs'] as const;

export const USAGE_VIEWS = ['share', 'volume'] as const;

export const usageSearchSchema = z.object({
  metric: optionalSearchEnum(USAGE_TABS),
  range: optionalSearchEnum(Object.values(GetModelUsageSeriesRange)),
  view: optionalSearchEnum(USAGE_VIEWS),
  models: z.array(z.string()).optional().catch(undefined),
  audience: optionalSearchEnum(Object.values(GetModelUsageSeriesAudience)),
  pinned: optionalSearchText,
});
