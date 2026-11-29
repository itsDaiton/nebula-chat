import { formatFixed } from '@/shared/utils/format/number';
import { plural } from '@/shared/utils/format/plural';

/** `0.8s` under a minute, `2m 13s` from there. */
export const formatDuration = (ms: number) => {
  if (ms < 60_000) return `${formatFixed(ms / 1000, 1)}s`;
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

/** Seconds as `m:ss`. */
export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** A wait as `11m` or `1h 5m`, never less than a minute. */
export const formatWait = (ms: number) => {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
};

/** A wait in words: `5 minutes`, `1 hour`, `4 hours`. */
export const formatWaitWords = (seconds: number) => {
  const minutes = Math.round(seconds / 60);
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${plural(hours, 'hour', 'hours')}`;
  }
  return `${minutes} ${plural(minutes, 'minute', 'minutes')}`;
};
