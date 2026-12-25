import { useMemo } from 'react';
import { areaY, crosshair, defineChart, stack } from '@tanstack/charts';
import { cursorHost } from '@tanstack/charts/cursor';
import { scalePoint } from '@tanstack/charts/scales/point';
import { Chart } from '@tanstack/charts/react/tooltip';
import { ChartKey } from '@/shared/components/charts/ChartKey';
import { useChartCursor } from '@/shared/components/charts/useChartCursor';
import type { StackedAreaChartProps } from '@/shared/types/types';
import { dayAxis, edgeAnchor, valueScale, valueTicks } from '@/shared/components/charts/chartAxes';
import { stackTotals, endLabels, seriesPaints, sortedDates } from '@/shared/utils/chartSeries';

const HEIGHT = 300;
const TOP = 10;
const BOTTOM = 24;
// The labels' column, from the same width as the `@min-[560px]` classes below; narrower, they wrap under the chart.
const LABELS_FROM = 560;
const LABELS_WIDTH = 138;

export const StackedAreaChart = ({
  data,
  series,
  activeSeries,
  onActiveSeriesChange,
  hoverIndex,
  onHoverIndexChange,
  ariaLabel,
  formatValue,
  formatDate,
}: StackedAreaChartProps) => {
  const dates = useMemo(() => sortedDates(data), [data]);
  const cursor = useChartCursor(dates, hoverIndex);
  const ticks = useMemo(() => valueTicks(stackTotals(data)), [data]);
  const paints = useMemo(() => seriesPaints(series, activeSeries), [series, activeSeries]);

  const definition = useMemo(() => {
    const keys = series.map(({ key }) => key);
    const axis = dayAxis(dates, formatDate);
    // Behaviour sits outside the builder: a responsive spec drops a focus or cursor returned from it.
    return defineChart({
      focus: 'group-x',
      focusRing: false,
      maxFocusDistance: Number.POSITIVE_INFINITY,
      cursor: { use: cursorHost, controller: cursor, mode: 'focus', match: 'x' },
      chart: ({ width }) => ({
        marks: [
          areaY(data, {
            x: 'date',
            y: 'value',
            z: 'seriesKey',
            color: 'seriesKey',
            layout: stack({ order: keys }),
            fillOpacity: 1,
            stroke: 'var(--panel)',
            strokeWidth: 2,
          }),
          crosshair({
            x: true,
            y: false,
            stroke: 'var(--foreground)',
            strokeOpacity: 1,
            strokeDasharray: '3 3',
          }),
        ],
        scales: {
          x: {
            scale: () => scalePoint().padding(0),
            axis: { ...axis, tickLabels: { ...axis.tickLabels, anchor: edgeAnchor(dates) } },
          },
          y: valueScale(ticks, formatValue),
        },
        margin: { top: TOP, right: width < LABELS_FROM ? 8 : LABELS_WIDTH, bottom: BOTTOM },
        color: { domain: keys, range: paints },
      }),
    });
  }, [data, dates, series, paints, ticks, cursor, formatDate, formatValue]);

  const labels = endLabels(data, series, {
    ceiling: ticks.at(-1) ?? 1,
    top: TOP,
    height: HEIGHT - TOP - BOTTOM,
  });

  return (
    <div className="@container relative text-muted-foreground">
      <Chart
        definition={definition}
        height={HEIGHT}
        ariaLabel={ariaLabel}
        onFocusGroupChange={([first]) =>
          onHoverIndexChange(first ? dates.indexOf(first.xValue) : null)
        }
        onSelect={(point) => point && onActiveSeriesChange(String(point.group))}
      />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs text-foreground-secondary @min-[560px]:block @min-[560px]:pt-0">
        {labels.map(({ key, label, y }, i) => (
          <li
            key={key}
            className="min-w-0 @min-[560px]:absolute @min-[560px]:right-0 @min-[560px]:w-[126px] @min-[560px]:-translate-y-1/2"
            style={{ top: y }}
          >
            <ChartKey label={label} paint={paints[i]} />
          </li>
        ))}
      </ul>
    </div>
  );
};
