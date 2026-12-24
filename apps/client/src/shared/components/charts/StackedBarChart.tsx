import { useMemo } from 'react';
import { barY, crosshair, defineChart, stack } from '@tanstack/charts';
import { cursorHost } from '@tanstack/charts/cursor';
import { scaleBand } from '@tanstack/charts/scales/band';
import { Chart } from '@tanstack/charts/react/tooltip';
import { ChartKey } from '@/shared/components/charts/ChartKey';
import { useChartCursor } from '@/shared/components/charts/useChartCursor';
import type { StackedBarChartProps } from '@/shared/types/types';
import { dayAxis, valueScale, valueTicks } from '@/shared/components/charts/chartAxes';
import { stackTotals, seriesPaints, sortedDates } from '@/shared/utils/chartSeries';

const HEIGHT = 272;

/** A bar per day, split by series, with the series named above it. */
export const StackedBarChart = ({
  data,
  series,
  hoverIndex,
  onHoverIndexChange,
  ariaLabel,
  formatValue,
  formatDate,
}: StackedBarChartProps) => {
  const dates = useMemo(() => sortedDates(data), [data]);
  const cursor = useChartCursor(dates, hoverIndex);
  const paints = useMemo(() => seriesPaints(series, null), [series]);

  const definition = useMemo(() => {
    const keys = series.map(({ key }) => key);
    return defineChart({
      marks: [
        crosshair({ x: { band: { fill: 'var(--foreground)', fillOpacity: 0.06 } }, y: false }),
        barY(data, {
          x: 'date',
          y: 'value',
          z: 'seriesKey',
          color: 'seriesKey',
          layout: stack({ order: keys }),
          maxThickness: 18,
          stroke: 'var(--panel)',
          strokeWidth: 1,
          radius: 2,
        }),
      ],
      scales: {
        x: {
          scale: () => scaleBand().padding(0.2),
          axis: dayAxis(dates, formatDate),
        },
        y: valueScale(valueTicks(stackTotals(data)), formatValue),
      },
      margin: { top: 10, bottom: 24 },
      color: { domain: keys, range: paints },
      focus: 'group-x',
      focusRing: false,
      maxFocusDistance: Number.POSITIVE_INFINITY,
      cursor: { use: cursorHost, controller: cursor, mode: 'focus', match: 'x' },
    });
  }, [data, dates, series, paints, cursor, formatDate, formatValue]);

  return (
    <div className="text-muted-foreground">
      <ul className="flex flex-wrap gap-x-4.5 gap-y-1 pt-1 pb-1.5 text-xs sm:pl-10">
        {series.map(({ key, label }, i) => (
          <li key={key}>
            <ChartKey label={label} paint={paints[i]} />
          </li>
        ))}
      </ul>
      <Chart
        definition={definition}
        height={HEIGHT}
        ariaLabel={ariaLabel}
        onFocusGroupChange={([first]) =>
          onHoverIndexChange(first ? dates.indexOf(first.xValue) : null)
        }
      />
    </div>
  );
};
