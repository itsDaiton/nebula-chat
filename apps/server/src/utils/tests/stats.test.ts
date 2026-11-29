import { describe, expect, it } from 'vitest';
import { ratio, sum } from '@server/utils/stats';

describe('sum', () => {
  it('adds the values, and is zero for none', () => {
    expect(sum([1, 2.5, 3])).toBe(6.5);
    expect(sum([])).toBe(0);
  });
});

describe('ratio', () => {
  it('divides the part by the whole', () => {
    expect(ratio(1, 4)).toBe(0.25);
  });

  it('is null over an empty whole', () => {
    expect(ratio(0, 0)).toBeNull();
  });
});
