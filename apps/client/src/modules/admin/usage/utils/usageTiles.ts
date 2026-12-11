import type { UsageTotals } from '@/libs/api/generated/model/usageTotals';
import type { UsageTab, UsageTileData } from '@/modules/admin/usage/types/types';
import { USAGE_DEFAULT_TAB } from '@/modules/admin/usage/utils/usageParams';
import { pointDelta, percentDelta } from '@/modules/admin/shared/utils/kpiDelta';
import { DASH } from '@/shared/utils/format/dash';
import { formatDuration } from '@/shared/utils/format/duration';
import { formatUsd } from '@/shared/utils/format/money';
import { formatCount, formatFixed } from '@/shared/utils/format/number';
import { formatPercent } from '@/shared/utils/format/percent';
import { formatCompactTokens } from '@/shared/utils/format/tokens';

const runTiles = ({ runs, runAverages }: UsageTotals): UsageTileData[] => {
  const average = (
    id: UsageTileData['id'],
    { value, previousValue }: { value: number | null; previousValue: number | null },
    format: (value: number) => string,
  ): UsageTileData => ({
    id,
    value: value === null ? DASH : format(value),
    delta: value === null || previousValue === null ? null : percentDelta(value, previousValue),
  });

  return [
    {
      id: 'runs',
      value: formatCount(runs.total),
      delta: percentDelta(runs.total, runs.previousTotal),
    },
    average('costPerRun', runAverages.costPerRun, formatUsd),
    average('tokensPerRun', runAverages.tokensPerRun, formatCompactTokens),
    average('stepsPerRun', runAverages.stepsPerRun, (value) => formatFixed(value, 1)),
    average('callsPerRun', runAverages.callsPerRun, (value) => formatFixed(value, 1)),
    average('durationMs', runAverages.durationMs, formatDuration),
  ];
};

export const usageTiles = (
  totals: UsageTotals,
  tab: UsageTab = USAGE_DEFAULT_TAB,
): UsageTileData[] => {
  if (tab === 'runs') return runTiles(totals);

  const counted = (
    id: 'prompts' | 'tokens' | 'spend' | 'activeUsers' | 'runs',
    format: (value: number) => string,
  ): UsageTileData => ({
    id,
    value: format(totals[id].total),
    delta: percentDelta(totals[id].total, totals[id].previousTotal),
  });
  const { rate, previousRate } = totals.cacheHitRate;

  return [
    counted('prompts', formatCount),
    counted('tokens', formatCompactTokens),
    counted('spend', formatUsd),
    counted('activeUsers', formatCount),
    counted('runs', formatCount),
    {
      id: 'cacheHitRate',
      value: rate === null ? DASH : formatPercent(rate),
      delta: pointDelta(rate, previousRate),
    },
  ];
};
