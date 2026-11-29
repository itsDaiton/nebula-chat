const LOCALE = 'en-GB';

const make = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, options);

const DAY = { day: 'numeric', month: 'short' } as const;
const DATE = { ...DAY, year: 'numeric' } as const;
const TIME = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
const SECONDS = { ...TIME, second: '2-digit' } as const;

const day = make(DAY);
const date = make(DATE);
const dateTime = make({ ...DAY, ...TIME });
const timestamp = make({ ...DAY, ...SECONDS });
const timestampFull = make({ ...DATE, ...SECONDS });
const utcDay = make({ ...DAY, timeZone: 'UTC' });
const utcDate = make({ ...DATE, timeZone: 'UTC' });
const clock = make(SECONDS);

// en-GB spells September with four letters, which breaks every three-letter month column.
const shortMonth = (text: string) => text.replace('Sept', 'Sep');
const at = (iso: string) => new Date(iso);

/** `12 Mar`, in the viewer's time zone. */
export const formatDay = (iso: string) => shortMonth(day.format(at(iso)));

/** `21 Oct 2026`, in the viewer's time zone. */
export const formatDate = (iso: string) => shortMonth(date.format(at(iso)));

/** `25 Oct, 09:14`, in the viewer's time zone. */
export const formatDateTime = (iso: string) => shortMonth(dateTime.format(at(iso)));

/** `27 Oct 21:02:11`, in the viewer's time zone. */
export const formatTimestamp = (iso: string) =>
  shortMonth(timestamp.format(at(iso))).replace(',', '');

/** `27 Oct 2026, 21:02:11`, in the viewer's time zone. */
export const formatTimestampFull = (iso: string) => shortMonth(timestampFull.format(at(iso)));

/** `1 Oct` for the UTC day of a timestamp or a `YYYY-MM-DD` key, the way the server buckets days. */
export const formatUtcDay = (value: string) => shortMonth(utcDay.format(at(value)));

/** `1 Oct 2026` for the UTC day of a timestamp or a `YYYY-MM-DD` key. */
export const formatUtcDate = (value: string) => shortMonth(utcDate.format(at(value)));

/** `21:02:11`, in the viewer's time zone. */
export const formatClockTime = (ms: number) => clock.format(new Date(ms));
