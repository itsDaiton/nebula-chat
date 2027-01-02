import { describe, expect, it } from 'vitest';
import { withRetiredChoices } from '@/modules/admin/shared/utils/filters/retiredChoices';

const options = [{ value: 'a', label: 'Alpha' }];

describe('withRetiredChoices', () => {
  it('keeps the options when nothing is chosen', () => {
    expect(withRetiredChoices(options, undefined)).toEqual(options);
  });

  it('keeps the label of a choice that is still listed', () => {
    expect(withRetiredChoices(options, 'a')).toEqual(options);
  });

  it('adds a retired choice under its id', () => {
    expect(withRetiredChoices(options, ['a', 'gone'])).toEqual([
      ...options,
      { value: 'gone', label: 'gone' },
    ]);
  });
});
