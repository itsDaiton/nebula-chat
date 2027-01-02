import { describe, expect, it } from 'vitest';
import { briefOf } from '@worker/runs/graph/state';
import type { RunStateValues } from '@worker/runs/graph/state';

describe('briefOf', () => {
  it('returns the Brief the Brief node saved', () => {
    const brief = { findings: [] } as unknown as NonNullable<RunStateValues['brief']>;
    expect(briefOf({ brief } as RunStateValues)).toBe(brief);
  });

  it('refuses to go on before the Brief node has run', () => {
    expect(() => briefOf({ brief: null } as RunStateValues)).toThrow('before the Brief node');
  });
});
