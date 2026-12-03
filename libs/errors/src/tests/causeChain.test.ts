import { describe, expect, it } from 'vitest';
import { causeChain } from '../causeChain';

describe('causeChain', () => {
  it('lists an error then its causes, outermost first', () => {
    const root = new Error('root');
    const mid = new Error('mid', { cause: root });
    const top = new Error('top', { cause: mid });
    expect(causeChain(top)).toEqual([top, mid, root]);
  });

  it('descends into an AggregateError', () => {
    const a = new Error('a');
    const b = new Error('b');
    const agg = new AggregateError([a, b]);
    expect(causeChain(agg)).toEqual([agg, a, b]);
  });

  it('stops at a cycle', () => {
    const a = new Error('a');
    const b = new Error('b', { cause: a });
    (a as { cause?: unknown }).cause = b;
    expect(causeChain(a)).toEqual([a, b]);
  });

  it('stops at a very deep chain', () => {
    let error = new Error('0');
    for (let i = 1; i < 50; i++) error = new Error(String(i), { cause: error });
    expect(causeChain(error).length).toBeLessThan(50);
  });

  it('is empty for a value that is not an Error', () => {
    expect(causeChain('boom')).toEqual([]);
    expect(causeChain(undefined)).toEqual([]);
  });

  it('skips a cause that is not an Error', () => {
    const top = new Error('top', { cause: 'text' });
    expect(causeChain(top)).toEqual([top]);
  });
});
