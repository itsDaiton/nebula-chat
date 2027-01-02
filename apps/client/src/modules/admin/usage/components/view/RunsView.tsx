import { RankedList } from '@/modules/admin/usage/components/table/RankedList';
import { RunsChartCard } from '@/modules/admin/usage/components/chart/RunsChartCard';
import { RunsTable } from '@/modules/admin/usage/components/table/RunsTable';
import { ViewShell } from '@/modules/admin/usage/components/chart/ViewShell';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import type { RunsViewProps, UsageViewContent } from '@/modules/admin/usage/types/types';
import { hasRuns, highlightedAgent, rankAgentRows } from '@/modules/admin/usage/utils/usageRunData';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatUsd } from '@/shared/utils/format/money';
import { resources } from '@/resources';

const text = resources.admin.usage;

/** The Runs tab: how Runs ended per day, and which Agent spent what on the hovered day. */
export const RunsView = ({ params, onPin }: RunsViewProps) => {
  const query = useUsageRunSeries(params);
  const series = query.data;
  const { hoverIndex, dayIndex, day, setHoverIndex } = useHoveredDay(series?.days);

  const contentOf = (): UsageViewContent => {
    if (!series) return null;
    if (!hasRuns(series)) return 'empty';
    return {
      note: text.notes.runs,
      table: <RunsTable series={series} />,
      chart: (
        <>
          <RunsChartCard
            series={series}
            hoverIndex={hoverIndex}
            onHoverIndexChange={setHoverIndex}
          />
          <RankedList
            rows={rankAgentRows(series, dayIndex)}
            dayLabel={day ? formatUtcDay(day) : ''}
            highlighted={highlightedAgent(series, params.pinned)}
            pinned={params.pinned}
            formatValue={formatUsd}
            onPin={onPin}
          />
        </>
      ),
    };
  };

  return <ViewShell text={text.runs} query={query} content={contentOf()} />;
};
