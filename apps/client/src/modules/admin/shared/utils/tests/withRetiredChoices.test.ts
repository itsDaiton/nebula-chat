import { describe, expect, it } from 'vitest';
import { withRetiredChoices } from '@/modules/admin/shared/utils/withRetiredChoices';

const options = [{ value: 'a', label: 'Alpha' }];

describe('withRetiredChoices', () => {
  it('keeps the options when every chosen id is listed', () => {
    expect(withRetiredChoices(options, ['a'])).toEqual(options);
  });

  it('adds a chosen id the catalog no longer lists, under its id', () => {
    expect(withRetiredChoices(options, ['a', 'gone'])).toEqual([
      { value: 'a', label: 'Alpha' },
      { value: 'gone', label: 'gone' },
    ]);
  });
});
