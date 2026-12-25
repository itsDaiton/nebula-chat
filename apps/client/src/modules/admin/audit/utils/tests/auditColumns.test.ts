import { describe, expect, it } from 'vitest';
import { auditColumns } from '@/modules/admin/audit/utils/auditColumns';
import { columnsWithPriority } from '@/modules/admin/shared/tests/columnsWithPriority';

describe('auditColumns', () => {
  it('gives up only the actor, on a phone', () => {
    expect(columnsWithPriority(auditColumns, 'low')).toEqual([]);
    expect(columnsWithPriority(auditColumns, 'medium')).toEqual(['actor']);
  });
});
