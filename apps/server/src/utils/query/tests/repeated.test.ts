import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import { repeatedQuery } from '@server/utils/query/repeated';

describe('repeatedQuery', () => {
  const schema = repeatedQuery(z.enum(['a', 'b']), 2);

  it('wraps a key given once', () => {
    expect(schema.parse('a')).toEqual(['a']);
  });

  it('keeps a repeated key and allows none', () => {
    expect(schema.parse(['a', 'b'])).toEqual(['a', 'b']);
    expect(schema.parse(undefined)).toBeUndefined();
  });

  it.each([[[]], [['a', 'b', 'a']], ['c']])('rejects %j', (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});
