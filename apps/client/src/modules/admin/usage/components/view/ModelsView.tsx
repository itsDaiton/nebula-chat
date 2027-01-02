import { ChartCard } from '@/modules/admin/usage/components/chart/ChartCard';
import { RankedList } from '@/modules/admin/usage/components/table/RankedList';
import { UsageTable } from '@/modules/admin/usage/components/table/UsageTable';
import { ViewShell } from '@/modules/admin/usage/components/chart/ViewShell';
import { useUsageSeries } from '@/modules/admin/usage/hooks/useUsageSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { ModelsViewProps, UsageViewContent } from '@/modules/admin/usage/types/types';
import { highlightedKey, rankRows } from '@/modules/admin/usage/utils/usageData';
import { isPinnableKey } from '@/modules/admin/usage/utils/usagePin';
import { formatSeriesValue } from '@/modules/admin/usage/utils/usageFormat';
import { formatUtcDay } from '@/shared/utils/format/date';
import { useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The Prompts, Tokens and Est. spend tabs: per-Model series, ranked list and chart. */
export const ModelsView = ({ params, onPin, onOpenRuns }: ModelsViewProps) => {
  const { models, getModelLabel } = useModelCatalog();
  const query = useUsageSeries(params);
  const series = query.data;
  const { hoverIndex, dayIndex, day, setHoverIndex } = useHoveredDay(series?.days);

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
          <ChartCard
            params={{ ...params, metric }}
            series={series}
            hoverIndex={hoverIndex}
            onHoverIndexChange={setHoverIndex}
            onPin={pin}
            highlighted={highlighted}
          />
          <RankedList
            rows={rankRows(series, dayIndex, params.view, models, getModelLabel)}
            dayLabel={day ? formatUtcDay(day) : ''}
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

  return <ViewShell text={text} query={query} content={contentOf()} />;
};
