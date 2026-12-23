import { describe, expect, it } from 'vitest';
import { containsPattern, searchQuery } from '@server/utils/query/search';

describe('containsPattern', () => {
  it('wraps the text in wildcards', () => {
    expect(containsPattern('hello')).toBe('%hello%');
  });

  it('escapes `%`, `_` and `\\` so they match themselves', () => {
    expect(containsPattern(String.raw`50%_\x`)).toBe(String.raw`%50\%\_\\x%`);
  });
});

describe('searchQuery', () => {
  const schema = searchQuery;

  it('trims the text', () => {
    expect(schema.parse('  hi ')).toBe('hi');
  });

  it.each(['', '   ', 'a'.repeat(101)])('rejects %j', (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});
