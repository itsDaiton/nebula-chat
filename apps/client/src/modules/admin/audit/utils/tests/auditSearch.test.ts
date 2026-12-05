import { describe, expect, it } from 'vitest';
import { auditSearchSchema } from '@/modules/admin/audit/utils/auditSearch';

const CURSOR = '5c1c57b4-a6ef-4f6c-9d8c-3f0c8f2d1e11';

describe('auditSearchSchema', () => {
  it('keeps a UUID cursor and a day, and drops what the API would refuse', () => {
    expect(auditSearchSchema.parse({ cursor: CURSOR, from: '2026-12-01' })).toMatchObject({
      cursor: CURSOR,
      from: '2026-12-01',
    });
    expect(auditSearchSchema.parse({ cursor: 'abc', from: '1 Dec' })).toEqual({
      actor: undefined,
      action: undefined,
      target: undefined,
      from: undefined,
      to: undefined,
      dir: undefined,
      cursor: undefined,
    });
  });
});
