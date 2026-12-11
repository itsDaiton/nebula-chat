import { useMemo } from 'react';
import { UsageChartFrame } from '@/modules/admin/usage/components/UsageChartFrame';
import type { UsageRunsChartCardProps } from '@/modules/admin/usage/types/types';
import { toRunChartData, toRunChartSeries } from '@/modules/admin/usage/utils/usageRunData';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatCount } from '@/shared/utils/format/number';
import { resources } from '@/resources';
import { StackedAreaChart } from '@/shared/components/charts/StackedAreaChart';

const text = resources.admin.usage.runs;

export const UsageRunsChartCard = ({
  series,
  hoverIndex,
  onHoverIndexChange,
}: UsageRunsChartCardProps) => {
  const data = useMemo(() => toRunChartData(series), [series]);
  const chartSeries = useMemo(() => toRunChartSeries(series), [series]);

  return (
    <UsageChartFrame title={text.chartTitle}>
      <StackedAreaChart
        data={data}
        series={chartSeries}
        hoverIndex={hoverIndex}
        onHoverIndexChange={onHoverIndexChange}
        ariaLabel={text.chartLabel}
        formatValue={formatCount}
        formatDate={formatUtcDay}
      />
    </UsageChartFrame>
  );
};
