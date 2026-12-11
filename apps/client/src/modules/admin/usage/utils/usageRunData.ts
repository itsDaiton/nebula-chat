import type { UsageRunSeries } from '@/libs/api/generated/model/usageRunSeries';
import type { UsageRankRow } from '@/modules/admin/usage/types/types';
import { resources } from '@/resources';
import type { ChartDatum, ChartSeries } from '@/shared/types/types';

const text = resources.admin.usage;

// Status colours mark the outcomes: a Run that ended badly stands out from the completed ones.
const OUTCOME_PAINTS = {
  completed: 'color-mix(in oklab, var(--success) 70%, var(--panel))',
  partial: 'var(--warning)',
  failed: 'var(--destructive)',
  cancelled: 'color-mix(in oklab, var(--foreground) 24%, var(--panel))',
} as const;

export const toRunChartSeries = (series: UsageRunSeries): ChartSeries[] =>
  series.outcomes.map(({ outcome }) => ({
    key: outcome,
    label: text.runs.outcomes[outcome],
    paint: OUTCOME_PAINTS[outcome],
  }));

export const toRunChartData = (series: UsageRunSeries): ChartDatum[] =>
  series.outcomes.flatMap(({ outcome, values }) =>
    series.days.map((date, i) => ({ date, seriesKey: outcome, value: values[i] ?? 0 })),
  );

export const hasRuns = (series: UsageRunSeries) =>
  series.outcomes.some(({ total }) => total > 0) || series.agents.length > 0;

/** The Agent the detail shows: the pinned one while it has spend, else the one that spent most. */
export const highlightedAgent = (series: UsageRunSeries, pinned: string | undefined) =>
  (series.agents.find(({ key }) => key === pinned) ?? series.agents[0])?.key ?? null;

const TOP_AGENTS = 8;

export const rankAgentRows = (series: UsageRunSeries, index: number): UsageRankRow[] => {
  const total = series.agents.reduce((sum, agent) => sum + (agent.spend[index] ?? 0), 0);
  const row = (key: string, label: string, kind: UsageRankRow['kind'], value: number) => ({
    key,
    label,
    kind,
    provider: null,
    value,
    share: total === 0 ? 0 : value / total,
    members: [] as UsageRankRow[],
  });
  const dayValue = (agent: UsageRunSeries['agents'][number]) => agent.spend[index] ?? 0;
  // The server lists Agents by range spend, so the top 8 are the same on every day.
  const kept = series.agents.slice(0, TOP_AGENTS);
  const rest = series.agents.slice(TOP_AGENTS);
  const rows: UsageRankRow[] = kept.map((agent) =>
    row(agent.key, agent.key, 'model', dayValue(agent)),
  );
  if (rest.length > 0) {
    rows.push({
      ...row(
        'other',
        text.other(rest.length),
        'other',
        rest.reduce((n, a) => n + dayValue(a), 0),
      ),
      tooltip: text.otherAgentsTooltip,
      members: rest.map((agent) => row(agent.key, agent.key, 'model', dayValue(agent))),
    });
  }
  return rows.sort((a, b) => b.share - a.share);
};
