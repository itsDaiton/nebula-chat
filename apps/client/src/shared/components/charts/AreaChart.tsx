import { useMemo } from 'react';
import { areaY, defineChart, dot, lineY } from '@tanstack/charts';
import { scalePoint } from '@tanstack/charts/scales/point';
import { Chart } from '@tanstack/charts/react/tooltip';
import type { AreaChartProps } from '@/shared/types/types';
import { dayAxis, edgeAnchor, valueScale, valueTicks } from '@/shared/components/charts/chartAxes';

const FILL = 'area-fill';

/** One daily series across the full width. A still picture: give it a table with the same numbers. */
export const AreaChart = ({
  dates,
  values,
  height,
  ariaLabel,
  formatValue,
  formatDate,
}: AreaChartProps) => {
  const definition = useMemo(() => {
    const rows = dates.map((date, i) => ({ date, value: values[i] ?? 0 }));
    const axis = dayAxis(dates, formatDate);
    return defineChart({
      gradients: [
        {
          id: FILL,
          stops: [
            { offset: 0, color: 'var(--foreground)', opacity: 0 },
            { offset: 1, color: 'var(--foreground)', opacity: 0.22 },
          ],
        },
      ],
      marks: [
        areaY(rows, { x: 'date', y: 'value', fill: `url(#${FILL})`, fillOpacity: 1 }),
        lineY(rows, {
          x: 'date',
          y: 'value',
          stroke: 'var(--foreground)',
          strokeWidth: 2,
          lineJoin: 'round',
        }),
        dot(rows.slice(-1), {
          x: 'date',
          y: 'value',
          r: 4.5,
          fill: 'var(--foreground)',
          stroke: 'var(--panel)',
          strokeWidth: 2,
        }),
      ],
      scales: {
        x: {
          scale: () => scalePoint().padding(0),
          axis: { ...axis, tickLabels: { ...axis.tickLabels, anchor: edgeAnchor(dates) } },
        },
        y: valueScale(valueTicks(values), formatValue),
      },
      margin: { top: 10, right: 8, bottom: 24 },
      pointer: false,
      keyboard: false,
    });
  }, [dates, values, formatValue, formatDate]);

  return (
    <div className="text-muted-foreground">
      <Chart definition={definition} height={height} ariaLabel={ariaLabel} />
    </div>
  );
};
