import { describe, expect, it } from 'vitest';
import { findLastModel } from '@/modules/chat/utils/findLastModel';

describe('findLastModel', () => {
  it('names the Model of the newest message that has one', () => {
    expect(findLastModel([{ model: 'a' }, { model: 'b' }, { model: null }, {}])).toBe('b');
  });

  it('is undefined when no message names a Model', () => {
    expect(findLastModel([{ model: null }, {}])).toBeUndefined();
    expect(findLastModel([])).toBeUndefined();
  });
});
