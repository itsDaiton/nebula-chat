import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));

import openapiPlugin from '@server/plugins/openapi.plugin';

const readyWith = async (schema: object) => {
  const app = Fastify();
  await app.register(openapiPlugin);
  app.get('/probe', { schema }, () => ({}));
  try {
    await app.ready();
  } finally {
    await app.close();
  }
};

describe('openapi plugin tag check', () => {
  it('boots when every route tag is declared', async () => {
    await expect(readyWith({ tags: ['Runs', 'Own keys', 'Health'] })).resolves.toBeUndefined();
  });

  it('fails the boot on a route tag it does not declare, naming the tag', async () => {
    await expect(readyWith({ tags: ['Health', 'Nope'] })).rejects.toThrow(/Nope/);
  });

  it('ignores the tags of a route hidden from the spec', async () => {
    await expect(readyWith({ hide: true, tags: ['Nope'] })).resolves.toBeUndefined();
  });
});
