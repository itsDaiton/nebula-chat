import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import { messages } from '../schema';
import { oneOf } from '../oneOf';

const render = (condition: ReturnType<typeof oneOf>) => new PgDialect().sqlToQuery(condition).sql;

describe('oneOf', () => {
  it('writes the column and each value, in order', () => {
    expect(render(oneOf(messages.role, ['user', 'assistant']))).toBe(
      '"messages"."role" in (\'user\', \'assistant\')',
    );
  });

  it('refuses a value that would break out of the SQL string', () => {
    expect(() => oneOf(messages.role, ["it's"])).toThrow(/quote/);
  });
});
