import { formatFixed } from '@/shared/utils/format/number';

/** `0.8s` under a minute, `2m 13s` from there. */
export const formatDuration = (ms: number) => {
  if (ms < 60_000) return `${formatFixed(ms / 1000, 1)}s`;
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

/** Seconds as `m:ss`. */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
