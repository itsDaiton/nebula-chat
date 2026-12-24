import { describe, expect, it } from 'vitest';
import { userColumns } from '@/modules/admin/users/utils/userColumns';
import { columnsWithPriority } from '@/modules/admin/shared/tests/columnsWithPriority';

describe('userColumns', () => {
  it('gives up Created and Sessions first', () => {
    expect(columnsWithPriority(userColumns, 'low')).toEqual(['createdAt', 'sessionsCount']);
    expect(columnsWithPriority(userColumns, 'medium')).toEqual([]);
  });
});
