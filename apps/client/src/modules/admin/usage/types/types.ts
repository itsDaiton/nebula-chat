import type { ReactNode } from 'react';
import type {
  usageSearchSchema,
  USAGE_TABS,
  USAGE_VIEWS,
} from '@/modules/admin/usage/utils/usageSearch';
import type { z } from 'zod';
import type { ModelProvider } from '@nebula-chat/contracts';
import type { UsageSeries } from '@/libs/api/generated/model/usageSeries';
import type { UsageSeriesSeriesItem } from '@/libs/api/generated/model/usageSeriesSeriesItem';
import type { UsageTotals } from '@/libs/api/generated/model/usageTotals';
import type { UsageDetail } from '@/libs/api/generated/model/usageDetail';
import type { UsageRunSeries } from '@/libs/api/generated/model/usageRunSeries';
import type { GetModelUsageSeriesAudience } from '@/libs/api/generated/model/getModelUsageSeriesAudience';
import type { GetModelUsageSeriesMetric } from '@/libs/api/generated/model/getModelUsageSeriesMetric';
import type { GetModelUsageSeriesRange } from '@/libs/api/generated/model/getModelUsageSeriesRange';
import type { KpiDelta } from '@/modules/admin/shared/types/types';

export type UsageView = (typeof USAGE_VIEWS)[number];

export type UsageTab = (typeof USAGE_TABS)[number];

/** What the Model usage page's URL holds; every field falls back to a default. */
export type UsageSearch = z.infer<typeof usageSearchSchema>;

type UsageBaseParams = {
  range: GetModelUsageSeriesRange;
  view: UsageView;
  models: string[] | undefined;
  audience: GetModelUsageSeriesAudience;
  pinned: string | undefined;
};

export type UsageModelParams = UsageBaseParams & { metric: GetModelUsageSeriesMetric };

type UsageRunsParams = UsageBaseParams & { metric: 'runs' };

export type UsageParams = UsageModelParams | UsageRunsParams;

export type UsageTotalsParams = Pick<UsageParams, 'range' | 'audience'>;

export type UsageToolbarProps = { params: UsageParams; onChange: (search: UsageSearch) => void };

export type UsageModelFilterProps = {
  selected: string[] | undefined;
  metric: UsageParams['metric'];
  onChange: (models: string[] | undefined) => void;
};

export type UsageAudienceFilterProps = {
  audience: GetModelUsageSeriesAudience;
  onChange: (audience: GetModelUsageSeriesAudience) => void;
};

export type UsageTileData = {
  id:
    | 'prompts'
    | 'tokens'
    | 'spend'
    | 'activeUsers'
    | 'runs'
    | 'cacheHitRate'
    | 'costPerRun'
    | 'tokensPerRun'
    | 'stepsPerRun'
    | 'callsPerRun'
    | 'durationMs';
  value: string;
  delta: KpiDelta | null;
};

export type UsageTilesProps = { totals: UsageTotals | undefined; tab: UsageTab };

export type UsageRankRow = {
  key: string;
  label: string;
  provider: ModelProvider | null;
  kind: UsageSeriesSeriesItem['kind'];
  value: number;
  share: number;
  members: UsageRankRow[];
  tooltip?: string;
};

export type UsageChartCardProps = {
  params: UsageModelParams;
  series: UsageSeries;
  hoverIndex: number | null;
  onHoverIndexChange: (index: number | null) => void;
  onPin: (key: string) => void;
  highlighted: string | null;
};

export type UsageRankedListProps = {
  rows: UsageRankRow[];
  onOpenRuns?: () => void;
  dayLabel: string;
  highlighted: string | null;
  pinned: string | undefined;
  formatValue: (value: number) => string;
  onPin: (key: string) => void;
};

export type UsageRankedRowProps = {
  row: UsageRankRow;
  /** The largest share in the list, which fills its bar. */
  topShare: number;
  onOpenRuns?: () => void;
  highlighted: boolean;
  pinned: boolean;
  formatValue: (value: number) => string;
  onPin: (key: string) => void;
};

/** Null until the series is read; `chart` is the chart and its ranked list, `table` the same data in rows. */
export type UsageViewContent =
  null | 'empty' | { note: string; chart: ReactNode; table: ReactNode };

export type UsageViewShellProps = {
  text: { dataLabel: string; loading: string; loadFailed: string; empty: string };
  query: { isPending: boolean; isError: boolean; isPlaceholderData: boolean };
  content: UsageViewContent;
};

export type UsageDayTableProps = {
  caption: string;
  days: readonly string[];
  columns: { key: string; label: string; cell: (dayIndex: number) => string }[];
};

export type UsageTableProps = {
  series: UsageSeries;
  metric: GetModelUsageSeriesMetric;
  view: UsageView;
};

export type UsageDetailBodyProps = {
  detail: Pick<
    UsageDetail,
    | 'inputPerCall'
    | 'outputPerCall'
    | 'costPerCall'
    | 'cacheReplays'
    | 'completionRate'
    | 'avgDurationMs'
    | 'trend'
  >;
  countLabel: string;
  count: number;
  trendLabel: string;
};

export type UsageRunsViewProps = {
  params: UsageRunsParams;
  onPin: (key: string) => void;
};

export type UsageModelsViewProps = {
  params: UsageModelParams;
  onPin: (key: string) => void;
  onOpenRuns: () => void;
};

export type UsageRunsChartCardProps = {
  series: UsageRunSeries;
  hoverIndex: number | null;
  onHoverIndexChange: (index: number | null) => void;
};

export type UsageDataFootnoteProps = { note: string; asTable: boolean; onToggle: () => void };

export type UsageRunsTableProps = { series: UsageRunSeries };

export type UsageHoverState = { day: string | null; setDay: (day: string | null) => void };

export type UsageTableState = { asTable: boolean; toggle: () => void };

export type UsageDetailPanelProps = { onClose: () => void };

export type UsageDetailShellProps = {
  text: Record<'close' | 'empty' | 'loading' | 'loadFailed' | 'count' | 'trendLabel', string>;
  icon?: ReactNode;
  /** Empty while there is no Model or Agent to show. */
  title: string;
  subtitle: string;
  day: string | null;
  isLoading: boolean;
  isError: boolean;
  detail: (UsageDetailBodyProps['detail'] & { count: number }) | undefined;
  onClose: () => void;
};

export type UsageModelDetailPanelProps = { params: UsageModelParams; onClose: () => void };

export type UsageAgentDetailPanelProps = { params: UsageRunsParams; onClose: () => void };
