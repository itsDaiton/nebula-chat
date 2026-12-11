import { describe, expect, it } from 'vitest';
import { createTokenTally } from '@worker/runs/tokenTally';

describe('createTokenTally', () => {
  it('adds what each Step used', () => {
    const tally = createTokenTally();
    tally.add(10);
    tally.add(5);
    expect(tally.used()).toBe(15);
  });

  it('is seeded from the Steps a resumed Run already completed', () => {
    const tally = createTokenTally();
    tally.seed(40);
    tally.add(2);
    expect(tally.used()).toBe(42);
  });
});
