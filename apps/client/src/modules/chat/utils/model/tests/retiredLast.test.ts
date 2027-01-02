import { describe, expect, it } from 'vitest';
import type { Model } from '@/libs/api/generated/model/model';
import { retiredLast } from '@/modules/chat/utils/model/retiredLast';

const model = (id: string, retired = false) => ({ id, retired }) as Model;

describe('retiredLast', () => {
  it('moves Retired Models below the rest, keeping the order within each', () => {
    const sorted = retiredLast([
      model('gpt-4o', true),
      model('gpt-5'),
      model('gpt-4.1', true),
      model('gpt-5-mini'),
    ]);

    expect(sorted.map(({ id }) => id)).toEqual(['gpt-5', 'gpt-5-mini', 'gpt-4o', 'gpt-4.1']);
  });
});
