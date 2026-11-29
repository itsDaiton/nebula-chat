const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of the UTC day an instant falls on, the way the server buckets days. */
export const toDateKey = (date: Date): string => date.toISOString().slice(0, 10);

export const todayKey = () => toDateKey(new Date());

/** `YYYY-MM-DD` of a calendar cell, which a date picker builds at local midnight. */
export const localDayKey = (date: Date): string => {
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
};

/** Whether a calendar day lies after the UTC day the server counts as today. */
export const isAfterUtcToday = (day: Date) => localDayKey(day) > todayKey();

export const startOfDay = (day: string) => `${day}T00:00:00Z`;

// `to` is exclusive on the API, so the last chosen day is included by stopping at the next midnight.
export const startOfNextDay = (day: string) =>
  `${toDateKey(new Date(Date.parse(startOfDay(day)) + DAY_MS))}T00:00:00Z`;
