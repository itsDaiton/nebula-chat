import { scaleLinear } from '@tanstack/charts/scales/linear';

const TICK_FONT_SIZE = 11;
const INTERVALS = 4;
const STEPS = [1, 2, 2.5, 5, 10];

/** Four even steps from zero that clear the largest value; whole values never get a fractional step. */
export const valueTicks = (values: readonly number[]): number[] => {
  const max = Math.max(0, ...values);
  const whole = values.every((value) => Number.isInteger(value));
  if (max === 0) return Array.from({ length: INTERVALS + 1 }, (_, i) => i);

  // A stack of shares can sum to a hair over 100, which must not buy another step.
  const wanted = (max / INTERVALS) * (1 - 1e-9);
  const magnitude = 10 ** Math.floor(Math.log10(wanted));
  const fits = (step: number) => step >= wanted && (!whole || Number.isInteger(step));
  const step = STEPS.map((size) => size * magnitude).find(fits) ?? Math.max(1, 10 * magnitude);
  return Array.from({ length: INTERVALS + 1 }, (_, i) => i * step);
};

/** About four even days from the first, and always the last. */
export const dayTicks = (dates: readonly string[]): string[] => {
  const last = dates.length - 1;
  const step = Math.max(1, Math.floor(dates.length / 4));
  return dates.filter((_, i) => i === last || (i % step === 0 && last - i >= step / 2));
};

export const valueScale = (ticks: number[], formatValue: (value: number) => string) => ({
  scale: scaleLinear().domain([0, ticks.at(-1) ?? 0]),
  grid: { stroke: 'var(--border)', strokeOpacity: 1 },
  axis: {
    line: false,
    ticks: { values: ticks, size: 0, padding: 8, format: formatValue },
    tickLabels: { fontSize: TICK_FONT_SIZE, opacity: 1 },
  },
});

export const dayAxis = (dates: readonly string[], formatDate: (date: string) => string) => ({
  line: false,
  ticks: { values: dayTicks(dates), size: 0, padding: 8, format: formatDate },
  tickLabels: {
    fontSize: TICK_FONT_SIZE,
    opacity: 1,
    thin: { minGap: 8, priority: 'ends' as const },
  },
});

/** The first and last day keep inside a plot that runs edge to edge. */
export const edgeAnchor =
  (dates: readonly string[]) =>
  ({ value }: { value: string }) => {
    if (dates.length > 1 && value === dates[0]) return 'start' as const;
    return value === dates.at(-1) ? ('end' as const) : ('middle' as const);
  };
