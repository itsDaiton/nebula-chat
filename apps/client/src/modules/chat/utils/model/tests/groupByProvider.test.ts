import { describe, expect, it } from 'vitest';
import type { Model } from '@/libs/api/generated/model/model';
import { groupByProvider } from '@/modules/chat/utils/model/groupByProvider';

const model = (id: string, provider: Model['provider'], retired = false) =>
  ({ id, provider, retired }) as Model;

describe('groupByProvider', () => {
  it('groups by provider in first-seen order, keeping each group in catalog order', () => {
    const groups = groupByProvider([
      model('a1', 'anthropic'),
      model('o1', 'openai'),
      model('a2', 'anthropic'),
    ]);

    expect(groups.map(([provider, models]) => [provider, models.map(({ id }) => id)])).toEqual([
      ['anthropic', ['a1', 'a2']],
      ['openai', ['o1']],
    ]);
  });

  it('puts Retired Models last in their group, without moving the provider', () => {
    const groups = groupByProvider([
      model('o1', 'openai', true),
      model('a1', 'anthropic'),
      model('o2', 'openai'),
    ]);

    expect(groups.map(([provider, models]) => [provider, models.map(({ id }) => id)])).toEqual([
      ['openai', ['o2', 'o1']],
      ['anthropic', ['a1']],
    ]);
  });

  it('is empty without Models', () => {
    expect(groupByProvider([])).toEqual([]);
  });
});
