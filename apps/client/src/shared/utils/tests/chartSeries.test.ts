import { describe, expect, it } from 'vitest';
import {
  ACTIVE_PAINT,
  endLabels,
  seriesPaints,
  sortedDates,
  stackTotals,
} from '@/shared/utils/chartSeries';

const series = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
  { key: 'c', label: 'C' },
] satisfies [unknown, unknown, unknown];

describe('seriesPaints', () => {
  it('paints the active series in the foreground and the rest in distinct greys', () => {
    const paints = seriesPaints(series, 'b');

    expect(paints[1]).toBe(ACTIVE_PAINT);
    expect(paints[0]).not.toBe(ACTIVE_PAINT);
    expect(paints[0]).not.toBe(paints[2]);
  });

  it('paints every series muted when none is active', () => {
    expect(seriesPaints(series, null)).not.toContain(ACTIVE_PAINT);
  });

  it('keeps a series’ own paint and gives the others the next greys', () => {
    const paints = seriesPaints([{ ...series[0], paint: 'red' }, series[1], series[2]], 'c');

    expect(paints[0]).toBe('red');
    expect(paints[2]).toBe(ACTIVE_PAINT);
    expect(paints[1]).toBe(seriesPaints([series[1]], null)[0]);
  });

  it('reuses the lightest grey past the last step', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ key: `s${i}`, label: `S${i}` }));
    const paints = seriesPaints(many, null);

    expect(paints.at(-1)).toBe(paints.at(-2));
  });
});

describe('days', () => {
  const data = [
    { date: '2026-10-02', seriesKey: 'a', value: 1 },
    { date: '2026-10-01', seriesKey: 'a', value: 1 },
    { date: '2026-10-02', seriesKey: 'b', value: 2 },
  ];

  it('lists each day once, oldest first', () => {
    expect(sortedDates(data)).toEqual(['2026-10-01', '2026-10-02']);
  });

  it('adds up each day across the series', () => {
    expect(stackTotals(data)).toEqual([3, 1]);
  });
});

describe('endLabels', () => {
  const plot = { ceiling: 100, top: 10, height: 200 };
  const place = (values: [number, number, number]) =>
    endLabels(
      series.map(({ key }, i) => ({ date: '2026-10-02', seriesKey: key, value: values[i] ?? 0 })),
      series,
      plot,
    ).map(({ y }) => y);

  it('centres each label on its band on the last day', () => {
    expect(place([40, 20, 40]).map(Math.round)).toEqual([170, 110, 50]);
  });

  it('pushes labels of thin bands up so they never overlap', () => {
    expect(place([0, 0, 0])).toEqual([210, 194, 178]);
  });

  it('keeps room for the labels above when the bands are at the top', () => {
    const [a, b, c] = endLabels(
      series.map(({ key }, i) => ({ date: '2026-10-02', seriesKey: key, value: i ? 0 : 400 })),
      series,
      plot,
    ).map(({ y }) => y);

    expect([a, b, c]).toEqual([32, 16, 0]);
  });
});
