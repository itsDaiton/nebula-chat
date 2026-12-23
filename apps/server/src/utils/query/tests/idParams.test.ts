import { describe, expect, it } from 'vitest';
import { idParams } from '@server/utils/query/idParams';

describe('idParams', () => {
  const schema = idParams('sessionId');

  it('accepts a uuid under the given key', () => {
    const id = '3b3d9780-0986-47cb-b5a7-2c497950aa14';

    expect(schema.parse({ sessionId: id })).toEqual({ sessionId: id });
  });

  it('rejects a missing or malformed id', () => {
    expect(schema.safeParse({}).success).toBe(false);
    expect(schema.safeParse({ sessionId: 'x' }).success).toBe(false);
  });
});
