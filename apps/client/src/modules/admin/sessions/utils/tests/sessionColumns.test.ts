import { describe, expect, it } from 'vitest';
import { sessionColumns } from '@/modules/admin/sessions/utils/sessionColumns';
import { columnsWithPriority } from '@/modules/admin/shared/tests/columnsWithPriority';

describe('sessionColumns', () => {
  it('gives up Archived first, then the Model and the Message count', () => {
    expect(columnsWithPriority(sessionColumns, 'low')).toEqual(['archived']);
    expect(columnsWithPriority(sessionColumns, 'medium')).toEqual(['model', 'messageCount']);
  });
});
