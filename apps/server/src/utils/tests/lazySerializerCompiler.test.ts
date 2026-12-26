import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { lazySerializerCompiler } from '@server/utils/lazySerializerCompiler';

const compile = (schema: z.ZodType) =>
  lazySerializerCompiler({ schema, method: 'GET', url: '/things' });

describe('lazySerializerCompiler', () => {
  it('compiles nothing until the first response, then only once', () => {
    let reads = 0;
    const schema = z.object({
      get id() {
        reads += 1;
        return z.string();
      },
    });

    const serialize = compile(schema);
    expect(reads).toBe(0);

    expect(serialize({ id: 'a' })).toBe('{"id":"a"}');
    const afterFirst = reads;
    expect(serialize({ id: 'b' })).toBe('{"id":"b"}');
    expect(reads).toBe(afterFirst);
  });

  it('refuses a response its schema does not allow', () => {
    expect(() => compile(z.object({ id: z.string() }))({ id: 1 })).toThrow(
      /does not match the schema/,
    );
  });
});
