import { describe, expect, it } from 'vitest';
import { cursorQuery, limitQuery } from '@server/utils/query/limit';

describe('limitQuery', () => {
  const schema = limitQuery('Users');

  it('defaults to the default limit and coerces text', () => {
    expect(schema.parse(undefined)).toBe(10);
    expect(schema.parse('25')).toBe(25);
  });

  it.each(['0', '101', '1.5', 'x'])('rejects %s', (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
});

describe('cursorQuery', () => {
  it('is an optional uuid', () => {
    expect(cursorQuery().safeParse(undefined).success).toBe(true);
    expect(cursorQuery().safeParse('nope').success).toBe(false);
  });
});
