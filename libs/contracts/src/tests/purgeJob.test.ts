import { describe, expect, it } from 'vitest';
import { purgeJobId, purgeJobSchema } from '../purgeJob';

describe('purgeJobSchema', () => {
  it('accepts the empty payload the worker enqueues', () => {
    expect(purgeJobSchema.safeParse({}).success).toBe(true);
  });
});

describe('purgeJobId', () => {
  it('is the same all through a UTC day', () => {
    expect(purgeJobId(new Date('2026-06-15T00:00:00.000Z'))).toBe('purge-2026-06-15');
    expect(purgeJobId(new Date('2026-06-15T23:59:59.999Z'))).toBe('purge-2026-06-15');
  });
});
