const LOCALE = 'en-GB';

const counts = [0, 1, 2].map(
  (digits) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: digits }),
);

/** `12,345`; with `maxFractionDigits` up to that many decimals, none trailing. */
export const formatCount = (value: number, maxFractionDigits: 0 | 1 | 2 = 0) =>
  counts[maxFractionDigits]!.format(value);

/** Exactly `digits` decimals, no grouping: `2.50`. */
export const formatFixed = (value: number, digits: number) => value.toFixed(digits);
