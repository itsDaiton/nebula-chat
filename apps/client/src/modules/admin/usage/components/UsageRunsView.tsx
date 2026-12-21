import { UsageRankedList } from '@/modules/admin/usage/components/UsageRankedList';
import { UsageRunsChartCard } from '@/modules/admin/usage/components/UsageRunsChartCard';
import { UsageRunsTable } from '@/modules/admin/usage/components/UsageRunsTable';
import { UsageViewShell } from '@/modules/admin/usage/components/UsageViewShell';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { UsageRunsViewProps, UsageViewContent } from '@/modules/admin/usage/types/types';
import { hasRuns, highlightedAgent, rankAgentRows } from '@/modules/admin/usage/utils/usageRunData';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatUsd } from '@/shared/utils/format/money';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The Runs tab: how Runs ended per day, and which Agent spent what on the hovered day. */
export const UsageRunsView = ({ params, onPin }: UsageRunsViewProps) => {
  const query = useUsageRunSeries(params);
  const series = query.data;
  const { hoverIndex, dayIndex, setHoverIndex } = useHoveredDay(series?.days);

  const contentOf = (): UsageViewContent => {
    if (!series) return null;
    if (!hasRuns(series)) return 'empty';
    return {
      note: text.notes.runs,
      table: <UsageRunsTable series={series} />,
      chart: (
        <>
          <UsageRunsChartCard
            series={series}
            hoverIndex={hoverIndex}
            onHoverIndexChange={setHoverIndex}
          />
          <UsageRankedList
            rows={rankAgentRows(series, dayIndex)}
            dayLabel={formatUtcDay(series.days[dayIndex])}
            highlighted={highlightedAgent(series, params.pinned)}
            pinned={params.pinned}
            formatValue={formatUsd}
            onPin={onPin}
          />
        </>
      ),
    };
  };

  return <UsageViewShell text={text.runs} query={query} content={contentOf()} />;
};
