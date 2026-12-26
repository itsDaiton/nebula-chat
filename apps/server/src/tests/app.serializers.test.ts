import { serializerCompiler } from 'fastify-zod-openapi';
import { expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';

vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));
// The eager compiler, so a schema that cannot be serialized fails here and not on a route's first response.
vi.mock('@server/utils/lazySerializerCompiler', () => ({
  lazySerializerCompiler: serializerCompiler,
}));

it("compiles every route's response schemas", async () => {
  const app = await createTestApp();
  await expect(app.ready()).resolves.toBeDefined();
  await app.close();
});
