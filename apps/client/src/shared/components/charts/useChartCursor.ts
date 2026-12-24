import { useMemo } from 'react';
import { createChartCursor } from '@tanstack/charts/cursor';

/** A chart's cursor held on the day at `hoverIndex`, which a list or panel beside the chart also reads. */
export const useChartCursor = (dates: readonly string[], hoverIndex: number | null) => {
  const cursor = useMemo(() => createChartCursor<string, number>(), []);

  // A guarded render-time write, since the hovered day can change outside the chart.
  const wanted = hoverIndex === null ? undefined : dates[hoverIndex];
  if (wanted !== cursor.getState()?.value?.x) {
    cursor.setState(
      wanted === undefined
        ? null
        : { anchor: 'value', value: { x: wanted }, source: 'programmatic', pinned: false },
    );
  }
  return cursor;
};
