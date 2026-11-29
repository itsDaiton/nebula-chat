import { describe, expect, it } from 'vitest';
import { orderQuery } from '@server/utils/query/order';

describe('orderQuery', () => {
  it('defaults to desc and accepts asc', () => {
    expect(orderQuery().parse(undefined)).toBe('desc');
    expect(orderQuery().parse('asc')).toBe('asc');
  });

  it('rejects any other value', () => {
    expect(orderQuery().safeParse('up').success).toBe(false);
  });
});
