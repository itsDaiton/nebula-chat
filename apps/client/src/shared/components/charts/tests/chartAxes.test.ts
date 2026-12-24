import { describe, expect, it } from 'vitest';
import { dayTicks, valueTicks } from '@/shared/components/charts/chartAxes';

describe('valueTicks', () => {
  it.each([
    ['counts', [420, 884], [0, 250, 500, 750, 1000]],
    ['few whole things, never by halves', [9, 3], [0, 5, 10, 15, 20]],
    ['one or two', [1, 0], [0, 1, 2, 3, 4]],
    ['small amounts of money', [0.03, 0.07], [0, 0.02, 0.04, 0.06, 0.08]],
    ['shares that add up to a hair over 100', [100.00000000000001], [0, 25, 50, 75, 100]],
    ['nothing at all', [0, 0], [0, 1, 2, 3, 4]],
  ])('steps evenly over %s', (_, values, expected) => {
    const ticks = valueTicks(values);

    expect(ticks).toHaveLength(expected.length);
    ticks.forEach((tick, i) => expect(tick).toBeCloseTo(expected[i] ?? Number.NaN));
  });
});

describe('dayTicks', () => {
  const days = (count: number) => Array.from({ length: count }, (_, i) => String(i));

  it('takes a day a week from a month, and the last instead of one right beside it', () => {
    expect(dayTicks(days(30))).toEqual(['0', '7', '14', '21', '29']);
  });

  it('labels every day of a week and copes with one day or none', () => {
    expect(dayTicks(days(7))).toEqual(days(7));
    expect(dayTicks(days(1))).toEqual(['0']);
    expect(dayTicks([])).toEqual([]);
  });
});
