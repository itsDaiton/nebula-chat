import { describe, expect, it } from 'vitest';
import type { Model } from '@/libs/api/generated/model/model';
import { effortScale } from '@/shared/utils/effortScale';
import { effortCatalog } from '@/test/models';

const [luna, sonnet, haiku] = effortCatalog.models as [Model, Model, Model];

describe('effortScale', () => {
  it('opens every declared level to a verified User, lowest first', () => {
    const shuffled: Model = {
      ...luna,
      parameters: { effort: { levels: ['max', 'none', 'medium'], default: 'medium' } },
    };

    expect(effortScale(shuffled, false)).toEqual({
      levels: ['none', 'medium', 'max'],
      openLevels: ['none', 'medium', 'max'],
      defaultLevel: 'medium',
    });
  });

  it('opens a Metered user the levels up to medium, and caps a default above it', () => {
    expect(effortScale(sonnet, true)).toEqual({
      levels: ['low', 'medium', 'high', 'xhigh', 'max'],
      openLevels: ['low', 'medium'],
      defaultLevel: 'medium',
    });
  });

  it('still names the levels of a Retired model, so an old Session can be read', () => {
    expect(effortScale({ ...luna, retired: true }, false)?.defaultLevel).toBe('medium');
  });

  it('is null for a Model that takes no effort', () => {
    expect(effortScale(haiku, false)).toBeNull();
  });
});
