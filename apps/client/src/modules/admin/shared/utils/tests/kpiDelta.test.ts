import { describe, expect, it } from 'vitest';
import { percentDelta, pointDelta } from '@/modules/admin/shared/utils/kpiDelta';

describe('percentDelta', () => {
  it('compares against the previous period and names the direction', () => {
    expect(percentDelta(200, 100)).toEqual({ direction: 'up', text: '100.0%' });
    expect(percentDelta(50, 100)).toEqual({ direction: 'down', text: '50.0%' });
    expect(percentDelta(100, 100)).toEqual({ direction: 'flat', text: '0.0%' });
  });

  it('has nothing to compare against an empty previous period', () => {
    expect(percentDelta(5, 0)).toBeNull();
  });
});

describe('pointDelta', () => {
  it('shows a rate change in percentage points', () => {
    expect(pointDelta(0.068, 0.059)).toEqual({ direction: 'up', text: '0.9 pt' });
    expect(pointDelta(0.05, 0.065)).toEqual({ direction: 'down', text: '1.5 pt' });
  });

  it('is flat for a change that rounds to nothing', () => {
    expect(pointDelta(0.5, 0.5004)).toEqual({ direction: 'flat', text: '0.0 pt' });
  });

  it('has nothing to compare without both rates', () => {
    expect(pointDelta(null, 0.5)).toBeNull();
    expect(pointDelta(0.5, null)).toBeNull();
  });
});
