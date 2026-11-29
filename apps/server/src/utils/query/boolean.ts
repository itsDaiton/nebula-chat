import { z } from 'zod';

// A query string carries `true`/`false` as text; the default applies to the text, as the spec shows it.
export const booleanQuery = (fallback?: boolean) => {
  const text = z.enum(['true', 'false']);
  return (fallback === undefined ? text : text.default(fallback ? 'true' : 'false')).transform(
    (value) => value === 'true',
  );
};
