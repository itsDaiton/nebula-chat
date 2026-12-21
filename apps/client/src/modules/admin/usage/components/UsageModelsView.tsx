import { UsageChartCard } from '@/modules/admin/usage/components/UsageChartCard';
import { UsageRankedList } from '@/modules/admin/usage/components/UsageRankedList';
import { UsageTable } from '@/modules/admin/usage/components/UsageTable';
import { UsageViewShell } from '@/modules/admin/usage/components/UsageViewShell';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageModelsViewProps, UsageViewContent } from '@/modules/admin/usage/types/types';
import { highlightedKey, rankRows } from '@/modules/admin/usage/utils/usageData';
import { isPinnableKey } from '@/modules/admin/usage/utils/usagePin';
import { formatSeriesValue } from '@/modules/admin/usage/utils/usageFormat';
import { formatUtcDay } from '@/shared/utils/format/date';
import { useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The Prompts, Tokens and Est. spend tabs: per-Model series, ranked list and chart. */
export const UsageModelsView = ({ params, onPin, onOpenRuns }: UsageModelsViewProps) => {
  const { models, getModelLabel } = useModelCatalog();
  const query = useUsageSeries(params);
  const series = query.data;
  const { hoverIndex, dayIndex, setHoverIndex } = useHoveredDay(series?.days);

  const pin = (key: string) => {
    if (isPinnableKey(series, key)) onPin(key);
  };

  const contentOf = (): UsageViewContent => {
    if (!series) return null;
    if (series.series.length === 0) return 'empty';
    // While a new metric loads, the dimmed chart keeps the labels and units of the data it shows.
    const { metric } = series;
    const highlighted = highlightedKey(series, params.pinned);
    return {
      note: text.notes[metric],
      table: <UsageTable series={series} metric={metric} view={params.view} />,
      chart: (
        <>
          <UsageChartCard
            params={{ ...params, metric }}
            series={series}
            hoverIndex={hoverIndex}
            onHoverIndexChange={setHoverIndex}
            onPin={pin}
            highlighted={highlighted}
          />
          <UsageRankedList
            rows={rankRows(series, dayIndex, params.view, models, getModelLabel)}
            dayLabel={formatUtcDay(series.days[dayIndex])}
            highlighted={highlighted}
            pinned={params.pinned}
            formatValue={(value) => formatSeriesValue(metric, params.view, value)}
            onPin={pin}
            onOpenRuns={onOpenRuns}
          />
        </>
      ),
    };
  };

  return <UsageViewShell text={text} query={query} content={contentOf()} />;
};
