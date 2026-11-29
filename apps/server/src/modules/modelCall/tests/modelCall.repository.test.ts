import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ fields: undefined as unknown, where: undefined as unknown }));

vi.mock('@server/db', () => ({
  db: {
    select: (fields: unknown) => {
      state.fields = fields;
      return {
        from: () => ({
          where: async (condition: unknown) => {
            state.where = condition;
            return [{ total: 0.5 }];
          },
        }),
      };
    },
  },
}));

import { modelCallRepository } from '@server/modules/modelCall/modelCall.repository';

describe('modelCallRepository.sumCostUsd', () => {
  it('leaves Own-key calls out of the sum', async () => {
    const total = await modelCallRepository.sumCostUsd(
      'user-1',
      new Date('2026-11-01T00:00:00Z'),
      new Date('2026-12-01T00:00:00Z'),
    );

    const dialect = new PgDialect();
    const selected = dialect.sqlToQuery((state.fields as { total: never }).total).sql;
    const { sql: where } = dialect.sqlToQuery(state.where as never);
    expect(total).toBe(0.5);
    expect(selected).toContain('filter (where not "model_calls"."own_key")');
    expect(where).toContain('"model_calls"."user_id" = $');
  });
});
