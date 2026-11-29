import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { allOrNone } from '@server/env/allOrNone';

const schema = z
  .object({ A: z.string().optional(), B: z.string().optional(), C: z.string().optional() })
  .check(allOrNone(['A', 'B', 'C'], 'Set all of A, B, C, or none'));

describe('allOrNone', () => {
  it.each([
    ['none set', {}],
    ['all set', { A: 'a', B: 'b', C: 'c' }],
  ])('passes when %s', (_case, input) => {
    expect(schema.safeParse(input).success).toBe(true);
  });

  it.each([
    ['one set', { A: 'a' }],
    ['two set', { A: 'a', C: 'c' }],
  ])('fails with its message when %s', (_case, input) => {
    const result = schema.safeParse(input);

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Set all of A, B, C, or none');
  });
});
