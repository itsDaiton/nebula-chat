import { formatFixed } from '@/shared/utils/format/number';

/** A ratio (0 to 1) as `12.5%`. */
export const formatPercent = (ratio: number, digits = 1) => `${formatFixed(ratio * 100, digits)}%`;

/** A change between two ratios in percentage points, as `1.5 pt`. */
export const formatPoints = (ratioChange: number) =>
  `${formatFixed(Math.abs(ratioChange) * 100, 1)} pt`;
