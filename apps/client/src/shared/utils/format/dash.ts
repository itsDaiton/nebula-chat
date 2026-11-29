/** The one glyph for a value that is absent. */
export const DASH = '—';

export const orDash = <T>(value: T | null | undefined, format: (value: T) => string = String) =>
  value === null || value === undefined || value === '' ? DASH : format(value);
