const LOCALE = 'en-GB';

const upTo = (digits: number) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: digits });
const counts = { 0: upTo(0), 1: upTo(1), 2: upTo(2) };

/** `12,345`; with `maxFractionDigits` up to that many decimals, none trailing. */
export const formatCount = (value: number, maxFractionDigits: 0 | 1 | 2 = 0) =>
  counts[maxFractionDigits].format(value);

/** Exactly `digits` decimals, no grouping: `2.50`. */
export const formatFixed = (value: number, digits: number) => value.toFixed(digits);
