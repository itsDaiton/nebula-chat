import type { UsageSeries } from '@/libs/api/generated/model/usageSeries';
import type { UsageSeriesSeriesItem } from '@/libs/api/generated/model/usageSeriesSeriesItem';
import type { UsageRankRow, UsageView } from '@/modules/admin/usage/types/types';
import type { Model } from '@/libs/api/generated/model/model';
import { findModel } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import type { ChartDatum, ChartSeries } from '@/shared/types/types';

const text = resources.admin.usage;

export const usageSeriesLabel = (
  item: UsageSeriesSeriesItem,
  getModelLabel: (id: string) => string,
) => {
  if (item.kind === 'run') return text.run;
  if (item.kind === 'other') return text.other(item.members.length);
  return getModelLabel(item.key);
};

/** The Model the chart highlights: the pinned one while it is in the data, else the largest. */
export const highlightedKey = (series: UsageSeries, pinned: string | undefined) => {
  const models = series.series.filter((item) => item.kind === 'model');
  // A pinned Model that fell into Other is still the one to show.
  const inOther = series.series.some((item) => item.members.some((m) => m.key === pinned));
  if (pinned && inOther) return pinned;
  return (models.find((item) => item.key === pinned) ?? models[0])?.key ?? null;
};

// Share rescales each day to 100; a day with nothing stays at zero.
export const dayTotals = (series: UsageSeries) =>
  series.days.map((_, i) =>
    series.series.reduce((total, item) => total + (item.values[i] ?? 0), 0),
  );

export const displayValue = (view: UsageView, value = 0, dayTotal = 0) => {
  if (view !== 'share') return value;
  return dayTotal === 0 ? 0 : (value / dayTotal) * 100;
};

export const toChartSeries = (
  series: UsageSeries,
  getModelLabel: (id: string) => string,
): ChartSeries[] =>
  series.series.map((item) => ({ key: item.key, label: usageSeriesLabel(item, getModelLabel) }));

export const toChartData = (series: UsageSeries, view: UsageView): ChartDatum[] => {
  const totals = dayTotals(series);
  return series.series.flatMap((item) =>
    series.days.map((date, i) => ({
      date,
      seriesKey: item.key,
      value: displayValue(view, item.values[i], totals[i]),
    })),
  );
};

export const rankRows = (
  series: UsageSeries,
  index: number,
  view: UsageView,
  models: Model[],
  getModelLabel: (id: string) => string,
): UsageRankRow[] => {
  const total = dayTotals(series)[index] ?? 0;
  const providerOf = (key: string) => findModel(models, key)?.provider ?? null;
  const row = (key: string, label: string, kind: UsageRankRow['kind'], value: number) => ({
    key,
    label,
    kind,
    provider: kind === 'model' ? providerOf(key) : null,
    value: displayValue(view, value, total),
    share: total === 0 ? 0 : value / total,
    members: [] as UsageRankRow[],
  });

  return series.series
    .map((item) => ({
      ...row(item.key, usageSeriesLabel(item, getModelLabel), item.kind, item.values[index] ?? 0),
      members: item.members.map((member) =>
        row(member.key, getModelLabel(member.key), 'model', member.values[index] ?? 0),
      ),
    }))
    .sort((a, b) => b.share - a.share);
};
