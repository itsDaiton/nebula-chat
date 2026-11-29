import { formatFixed } from '@/shared/utils/format/number';

/** `$1.20`; four decimals under a cent so a tiny cost never reads as `$0.00`. */
export const formatUsd = (value: number) =>
  value > 0 && value < 0.01 ? `$${formatFixed(value, 4)}` : `$${formatFixed(value, 2)}`;
