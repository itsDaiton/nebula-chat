import { z } from 'zod';

// A query string carries `true`/`false` as text; the default applies to the text, as the spec shows it.
export const booleanQuery = (fallback?: boolean) => {
  const text = z.enum(['true', 'false']);
  if (fallback === undefined) return text.transform((value) => value === 'true');
  const fallbackText = fallback ? 'true' : 'false';
  return text.default(fallbackText).transform((value) => value === 'true');
};
