import { describe, expect, it } from 'vitest';
import { ownKeyRewrapJobSchema } from '../keyRewrap';

describe('ownKeyRewrapJobSchema', () => {
  it('accepts the empty payload', () => {
    expect(ownKeyRewrapJobSchema.safeParse({}).success).toBe(true);
  });
});
