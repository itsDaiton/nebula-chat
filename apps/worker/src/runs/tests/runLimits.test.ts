import { describe, expect, it } from 'vitest';
import { nearBudget } from '@worker/runs/runLimits';
import type { RunLimits } from '@worker/runs/runLimits';

const limits = { tokenBudget: 1000, handoffThreshold: 0.8 } as RunLimits;

describe('nearBudget', () => {
  it('is false below the handoff threshold of the budget', () => {
    expect(nearBudget(limits, 799)).toBe(false);
  });

  it('is true at and above it', () => {
    expect(nearBudget(limits, 800)).toBe(true);
    expect(nearBudget(limits, 5000)).toBe(true);
  });
});
