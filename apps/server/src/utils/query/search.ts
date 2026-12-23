import { z } from 'zod';

export const searchQuery = z.string().trim().min(1).max(100);

// `%`, `_` and `\` are literal in a search, so each is escaped before it joins an `ilike` pattern.
export const containsPattern = (search: string) => {
  const escaped = search.replace(/[\\%_]/g, String.raw`\$&`);
  // eslint-disable-next-line no-restricted-syntax -- the one place a pattern is built, from escaped text
  return `%${escaped}%`;
};
