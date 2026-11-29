import { describe, expect, it } from 'vitest';
import { plural } from '@/shared/utils/format/plural';

describe('plural', () => {
  it('picks the singular only for one', () => {
    expect(plural(1, 'entry', 'entries')).toBe('entry');
    expect(plural(0, 'entry', 'entries')).toBe('entries');
    expect(plural(2, 'entry', 'entries')).toBe('entries');
  });
});
