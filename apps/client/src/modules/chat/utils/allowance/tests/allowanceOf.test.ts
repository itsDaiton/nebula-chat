import { describe, expect, it } from 'vitest';
import { allowanceOf } from '@/modules/chat/utils/allowance/allowanceOf';

const messages = (remaining: number, limit: number) =>
  ({ kind: 'message', metered: true, used: limit - remaining, remaining, limit }) as const;
const spend = (remaining: number) =>
  ({
    kind: 'spend',
    capped: true,
    used: 1 - remaining,
    remaining,
    limit: 1,
    resetsAt: '2026-12-01T00:00:00.000Z',
  }) as const;

describe('allowanceOf', () => {
  it('has nothing to show while no allowance is read', () => {
    expect(allowanceOf(null, null)).toBeNull();
  });

  it.each([
    [3, 10, true],
    [1, 10, true],
    [30, 100, true],
    [4, 10, false],
    [10, 10, false],
    [31, 100, false],
    // 30% of the limit rounds down to zero, so one message left still warns.
    [1, 3, true],
    [2, 3, false],
  ])('with %i of %i left, is low: %s', (remaining, limit, isLow) => {
    expect(allowanceOf(messages(remaining, limit), null)).toMatchObject({ status: 'left', isLow });
  });

  it.each([
    [1, false],
    [0.37, false],
    [0.3, true],
    [0.05, true],
  ])('with $%f of a $1 spend allowance left, is low: %s', (remaining, isLow) => {
    expect(allowanceOf(spend(remaining), null)).toMatchObject({ status: 'left', isLow });
  });

  it('is spent at zero, with the reset date of a spend allowance', () => {
    expect(allowanceOf(messages(0, 10), null)).toEqual({
      status: 'spent',
      kind: 'message',
      isReadSpent: true,
    });
    expect(allowanceOf(spend(0), null)).toEqual({
      status: 'spent',
      kind: 'spend',
      isReadSpent: true,
      resetsAt: '2026-12-01T00:00:00.000Z',
    });
  });

  it('counts a refused send as spent even when the read is stale or missing', () => {
    expect(allowanceOf(messages(5, 10), 'message')).toMatchObject({
      status: 'spent',
      isReadSpent: false,
    });
    expect(allowanceOf(null, 'spend')).toEqual({
      status: 'spent',
      kind: 'spend',
      isReadSpent: false,
    });
  });
});
