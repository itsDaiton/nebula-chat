import { resources } from '@/resources';

const text = resources.relativeTime;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A compact age such as `2m`, `3h` or `1w`; Intl's narrow style can't produce these. */
export const formatRelativeTime = (dateString: string, now: number): string => {
  const elapsed = Math.max(0, now - new Date(dateString).getTime());
  const days = Math.floor(elapsed / DAY);

  if (elapsed < MINUTE) return text.now;
  if (elapsed < HOUR) return text.minutes(Math.floor(elapsed / MINUTE));
  if (elapsed < DAY) return text.hours(Math.floor(elapsed / HOUR));
  if (days < 7) return text.days(days);
  if (days < 30) return text.weeks(Math.floor(days / 7));
  if (days < 365) return text.months(Math.floor(days / 30));
  return text.years(Math.floor(days / 365));
};

const LONG_FORMAT = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

/** A spelled-out age such as `3 months ago`, on the same thresholds as `formatRelativeTime`. */
export const formatLongRelativeTime = (dateString: string, now: number): string => {
  const elapsed = Math.max(0, now - new Date(dateString).getTime());
  const days = Math.floor(elapsed / DAY);

  if (elapsed < MINUTE) return text.justNow;
  if (elapsed < HOUR) return LONG_FORMAT.format(-Math.floor(elapsed / MINUTE), 'minute');
  if (elapsed < DAY) return LONG_FORMAT.format(-Math.floor(elapsed / HOUR), 'hour');
  if (days < 7) return LONG_FORMAT.format(-days, 'day');
  if (days < 30) return LONG_FORMAT.format(-Math.floor(days / 7), 'week');
  if (days < 365) return LONG_FORMAT.format(-Math.floor(days / 30), 'month');
  return LONG_FORMAT.format(-Math.floor(days / 365), 'year');
};
