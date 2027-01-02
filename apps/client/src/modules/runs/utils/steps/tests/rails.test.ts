import { describe, expect, it } from 'vitest';
import type { StepRow } from '@/modules/runs/types/types';
import { stepRails } from '@/modules/runs/utils/steps/rails';
import { aStep } from '@/test/runs';

const rowsAt = (...depths: number[]): StepRow[] =>
  depths.map((depth, index) => ({
    step: aStep(String(index), 'delegate', 'analyst', 1),
    depth,
  }));

const railsOf = (...depths: number[]) => {
  const rows = rowsAt(...depths);
  return rows.map((_, index) => stepRails(rows, index));
};

describe('stepRails', () => {
  it('runs a line on to the next Step under the same parent, and ends it at the last', () => {
    expect(railsOf(0, 1, 1, 0, 1)).toEqual([[], [1], [], [], []]);
  });

  it('carries the outer line past the Steps nested between two siblings', () => {
    expect(railsOf(0, 1, 2, 2, 1)).toEqual([[], [1], [1, 2], [1], []]);
  });
});
