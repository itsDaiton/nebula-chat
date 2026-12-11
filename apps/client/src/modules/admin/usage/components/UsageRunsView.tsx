import { UsageDataFootnote } from '@/modules/admin/usage/components/UsageDataFootnote';
import { UsageRankedList } from '@/modules/admin/usage/components/UsageRankedList';
import { UsageRunsChartCard } from '@/modules/admin/usage/components/UsageRunsChartCard';
import { UsageRunsTable } from '@/modules/admin/usage/components/UsageRunsTable';
import { UsageViewShell } from '@/modules/admin/usage/components/UsageViewShell';
import { useUsageRunSeries } from '@/modules/admin/usage/hooks/useUsageRunSeries';
import { useHoveredDay } from '@/modules/admin/usage/hooks/useHoveredDay';
import { useUsageTableStore } from '@/modules/admin/usage/stores/useUsageTableStore';
import type { UsageRunsViewProps } from '@/modules/admin/usage/types/types';
import { hasRuns, highlightedAgent, rankAgentRows } from '@/modules/admin/usage/utils/usageRunData';
import { formatUtcDay } from '@/shared/utils/format/date';
import { formatUsd } from '@/shared/utils/format/money';
import { resources } from '@/resources';

const text = resources.admin.usage;
const runText = text.runs;

/** The Runs tab: how Runs ended per day, and which Agent spent what on the hovered day. */
export const UsageRunsView = ({ params, onPin }: UsageRunsViewProps) => {
  const { data: series, isPending, isError, isPlaceholderData: stale } = useUsageRunSeries(params);
  const asTable = useUsageTableStore((state) => state.asTable);
  const toggleTable = useUsageTableStore((state) => state.toggle);

  const { hoverIndex, dayIndex, setHoverIndex } = useHoveredDay(series?.days);

  return (
    <UsageViewShell
      label={runText.dataLabel}
      loadingLabel={runText.loading}
      errorText={runText.loadFailed}
      emptyText={runText.empty}
      isPending={isPending}
      isError={isError}
      isStale={stale}
      isEmpty={series ? !hasRuns(series) : false}
    >
      {series && hasRuns(series) && (
        <>
          {asTable ? (
            <div className="px-5">
              <UsageRunsTable series={series} />
            </div>
          ) : (
            <div className="grid gap-4 px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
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
            </div>
          )}
          <UsageDataFootnote note={text.notes.runs} asTable={asTable} onToggle={toggleTable} />
        </>
      )}
    </UsageViewShell>
  );
};
