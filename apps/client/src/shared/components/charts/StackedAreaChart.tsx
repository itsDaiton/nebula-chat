import { useMemo } from 'react';
import { areaY, crosshair, defineChart, stack } from '@tanstack/charts';
import { createChartCursor, cursorHost } from '@tanstack/charts/cursor';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleUtc } from '@tanstack/charts/scales/time';
import { Chart } from '@tanstack/charts/react/tooltip';
import type { StackedAreaChartProps } from '@/shared/types/types';
import { dateIndexOf, seriesPaints, sortedDates } from '@/shared/utils/chartSeries';
import { toDateKey } from '@/shared/utils/dayKey';

const HEIGHT = 240;

export const StackedAreaChart = ({
  data,
  series,
  activeSeries = null,
  onActiveSeriesChange,
  hoverIndex,
  onHoverIndexChange,
  ariaLabel,
  formatValue,
  formatDate,
}: StackedAreaChartProps) => {
  const cursor = useMemo(() => createChartCursor<Date, number>(), []);
  const dates = useMemo(() => sortedDates(data), [data]);

  // The list owns hoverIndex too, so a guarded render-time write keeps the crosshair on it.
  const wanted = hoverIndex === null ? undefined : dates[hoverIndex];
  const current = cursor.getState()?.value?.x;
  if ((wanted ?? null) !== (current ? toDateKey(current) : null)) {
    cursor.setState(
      wanted
        ? { anchor: 'value', value: { x: new Date(wanted) }, source: 'programmatic', pinned: false }
        : null,
    );
  }

  const definition = useMemo(() => {
    const keys = series.map(({ key }) => key);
    return defineChart({
      marks: [
        areaY(
          data.map((d) => ({ ...d, day: new Date(d.date) })),
          {
            x: 'day',
            y: 'value',
            z: 'seriesKey',
            color: 'seriesKey',
            layout: stack({ order: keys }),
            fillOpacity: 1,
          },
        ),
        crosshair({ x: true, y: false, marker: true, strokeDasharray: '3 3' }),
      ],
      scales: {
        x: {
          scale: scaleUtc,
          axis: { ticks: { format: (value) => formatDate(toDateKey(new Date(value))) } },
        },
        y: {
          scale: scaleLinear,
          grid: true,
          axis: { ticks: { format: (value) => formatValue(Number(value)) } },
        },
      },
      color: { domain: keys, range: seriesPaints(series, activeSeries) },
      focus: 'group-x',
      maxFocusDistance: Number.POSITIVE_INFINITY,
      cursor: { use: cursorHost, controller: cursor, mode: 'focus', match: 'x' },
    });
  }, [data, series, activeSeries, cursor, formatDate, formatValue]);

  return (
    <div className="text-muted-foreground">
      <Chart
        definition={definition}
        height={HEIGHT}
        ariaLabel={ariaLabel}
        onFocusGroupChange={([first]) =>
          onHoverIndexChange(first ? dateIndexOf(dates, first.xValue as Date) : null)
        }
        onSelect={(point) => point && onActiveSeriesChange?.(String(point.group))}
      />
    </div>
  );
};
