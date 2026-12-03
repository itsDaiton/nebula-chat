import type { SQL } from 'drizzle-orm';

/** An optional filter: no condition when the value is absent, so `and()` skips it. */
export const whenDefined = <T>(value: T | undefined, filter: (present: T) => SQL) =>
  value === undefined ? undefined : filter(value);
