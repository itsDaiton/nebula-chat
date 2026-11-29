import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { blankAsUnset } from '@server/env/blankAsUnset';

const schema = blankAsUnset(z.string().min(3));

describe('blankAsUnset', () => {
  it('reads an empty value as unset', () => {
    expect(schema.parse('')).toBeUndefined();
  });

  it('accepts a missing value', () => {
    expect(schema.parse(undefined)).toBeUndefined();
  });

  it('still validates a value that is set', () => {
    expect(schema.parse('abc')).toBe('abc');
    expect(schema.safeParse('ab').success).toBe(false);
  });
});
