import { formatCount } from '@/shared/utils/format/number';

/** `1,234,567` */
export const formatTokens = (count: number) => formatCount(count);

/** `128K`, `1.2M`: one decimal, dropped when it is zero. */
export const formatCompactTokens = (count: number) => {
  if (count >= 1_000_000) return `${formatCount(count / 1_000_000, 1)}M`;
  if (count >= 1_000) return `${formatCount(count / 1_000, 1)}K`;
  return formatCount(count);
};
