import type { ChartDatum, ChartEndLabel, ChartSeries } from '@/shared/types/types';

// Muted steps are a share of the foreground over the panel, so one list serves light and dark.
const MUTED_STEPS = [47, 37, 28, 21, 15, 11];
const FAINTEST_STEP = 8;

export const ACTIVE_PAINT = 'var(--foreground)';

const mutedPaint = (step: number): string =>
  `color-mix(in oklab, var(--foreground) ${MUTED_STEPS[step] ?? FAINTEST_STEP}%, var(--panel))`;

// One paint per series in stack order; the active one takes the foreground, the rest distinct greys.
export const seriesPaints = (
  series: readonly ChartSeries[],
  activeSeries: string | null,
): string[] => {
  let step = 0;
  return series.map((s) => {
    if (s.paint) return s.paint;
    return s.key === activeSeries ? ACTIVE_PAINT : mutedPaint(step++);
  });
};

export const sortedDates = (data: readonly ChartDatum[]): string[] =>
  [...new Set(data.map((d) => d.date))].sort((a, b) => a.localeCompare(b));

export const stackTotals = (data: readonly ChartDatum[]): number[] => {
  const totals = new Map<string, number>();
  for (const { date, value } of data) totals.set(date, (totals.get(date) ?? 0) + value);
  return [...totals.values()];
};

const LABEL_GAP = 16;

/** Where each series' label sits at the chart's right edge: centred on its last band, pushed up off the one below. */
export const endLabels = (
  data: readonly ChartDatum[],
  series: readonly ChartSeries[],
  { ceiling, top, height }: { ceiling: number; top: number; height: number },
): ChartEndLabel[] => {
  const lastDay = sortedDates(data).at(-1);
  let below = 0;
  let previous = Number.POSITIVE_INFINITY;

  return series.map(({ key, label }, index) => {
    const value = data.find((d) => d.date === lastDay && d.seriesKey === key)?.value ?? 0;
    const centre = top + height * (1 - (below + value / 2) / ceiling);
    // The labels still to come need their own room above this one.
    const highest = (series.length - 1 - index) * LABEL_GAP;
    const y = Math.max(highest, Math.min(centre, previous - LABEL_GAP));
    below += value;
    previous = y;
    return { key, label, y };
  });
};
