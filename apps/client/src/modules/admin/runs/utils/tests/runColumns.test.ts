import { describe, expect, it } from 'vitest';
import { runColumns } from '@/modules/admin/runs/utils/runColumns';
import { columnsWithPriority } from '@/modules/admin/shared/tests/columnsWithPriority';

describe('runColumns', () => {
  it('gives up Duration and Steps first, then all but status, Session and start', () => {
    expect(columnsWithPriority(runColumns, 'low')).toEqual(['durationMs', 'stepCount']);
    expect(columnsWithPriority(runColumns, 'medium')).toEqual(['owner', 'tokensUsed', 'costUsd']);
  });
});
