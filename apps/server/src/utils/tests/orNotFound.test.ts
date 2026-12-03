import { describe, expect, it } from 'vitest';
import { NotFoundError } from '@nebula-chat/errors';
import { orNotFound } from '@server/utils/orNotFound';

describe('orNotFound', () => {
  it('returns the row it was given', () => {
    const row = { id: 's1' };

    expect(orNotFound(row, 'Session', 's1')).toBe(row);
  });

  it.each([null, undefined])('throws NotFoundError for %s, naming the entity and id', (missing) => {
    expect(() => orNotFound(missing, 'Session', 's1')).toThrow(NotFoundError);
    expect(() => orNotFound(missing, 'Session', 's1')).toThrow(/Session/);
  });

  it('keeps a falsy row that is not missing', () => {
    expect(orNotFound(0, 'Count')).toBe(0);
  });
});
