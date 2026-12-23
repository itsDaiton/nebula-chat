import { describe, expect, it } from 'vitest';
import { booleanQuery } from '@server/utils/query/boolean';

describe('booleanQuery', () => {
  it('turns the text into a boolean', () => {
    expect(booleanQuery().parse('true')).toBe(true);
    expect(booleanQuery().parse('false')).toBe(false);
  });

  it('rejects other text', () => {
    expect(booleanQuery().safeParse('yes').success).toBe(false);
  });

  it('falls back to the given default when the key is absent', () => {
    expect(booleanQuery(false).parse(undefined)).toBe(false);
    expect(booleanQuery(true).parse(undefined)).toBe(true);
  });
});
