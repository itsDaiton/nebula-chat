import { describe, expect, it } from 'vitest';
import { allowanceState } from '@/modules/chat/utils/allowanceState';

describe('allowanceState', () => {
  it('has nothing to show or spend while no allowance is read', () => {
    expect(allowanceState(null, false)).toEqual({ allowance: null, isLow: false, isSpent: false });
  });

  it('is low near the end and spent at zero', () => {
    expect(allowanceState({ remaining: 2, limit: 10 }, false)).toMatchObject({
      isLow: true,
      isSpent: false,
    });
    expect(allowanceState({ remaining: 0, limit: 10 }, false)).toMatchObject({ isSpent: true });
  });

  it('counts a refused send as spent even when the read is stale', () => {
    expect(allowanceState({ remaining: 5, limit: 10 }, true)).toMatchObject({
      isLow: false,
      isSpent: true,
    });
  });
});
