import type { OverviewDelta } from '@/modules/admin/types/types';
import { formatPercent, formatPoints } from '@/shared/utils/format/percent';

const direction = (change: number): OverviewDelta['direction'] => {
  if (change > 0) return 'up';
  if (change < 0) return 'down';
  return 'flat';
};

/** The relative change against the previous period; none when that period had nothing to compare. */
export const percentDelta = (current: number, previous: number): OverviewDelta | null => {
  if (previous === 0) return null;
  const change = (current - previous) / previous;
  return { direction: direction(change), text: formatPercent(Math.abs(change)) };
};

/** A rate's change in percentage points, since a percent of a percent misleads. */
export const pointDelta = (
  current: number | null,
  previous: number | null,
): OverviewDelta | null => {
  if (current === null || previous === null) return null;
  const change = Math.round((current - previous) * 1000) / 1000;
  return { direction: direction(change), text: formatPoints(change) };
};
