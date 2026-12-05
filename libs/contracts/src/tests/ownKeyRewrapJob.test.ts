import { describe, expect, it } from 'vitest';
import { ownKeyRewrapJobSchema } from '../ownKeyRewrapJob';

describe('ownKeyRewrapJobSchema', () => {
  it('accepts the empty payload', () => {
    expect(ownKeyRewrapJobSchema.safeParse({}).success).toBe(true);
  });
});
