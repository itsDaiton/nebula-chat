import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_MODELS,
  MODEL_CATALOG,
  MODEL_CATALOG_HASH,
  MODEL_CATALOG_VERSION,
  MODEL_IDS,
} from '@nebula-chat/contracts';
import { createTestApp } from '@server/test/app';
import { guestSession } from '@server/test/session';

// No database in a unit test; this also keeps the real pg Pool out of the process.
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));

// Faking `@server/auth` gives the `user` gate a controllable session.
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

vi.mock('@server/redis', () => ({
  redis: { connection: {}, close: vi.fn(async () => undefined) },
  closeRedis: vi.fn(async () => undefined),
}));

vi.mock('@server/modules/stream/stream.repository', async () => {
  const { streamRepositoryFake } = await import('@server/test/memoryReplyStreams.js');
  return { streamRepository: streamRepositoryFake };
});

import { auth } from '@server/auth';

const mockedGetSession = vi.mocked(auth.api.getSession);

let app: FastifyInstance;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/models', () => {
  beforeEach(() => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
  });

  it('answers 401 to a caller with no session', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.statusCode).toBe(401);
  });

  it('serves the catalog to a Guest', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ models: { id: string }[] }>().models.map((model) => model.id)).toEqual([
      ...MODEL_IDS,
    ]);
  });

  it('describes each Model with its label, provider, limits, temperature support and prices', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.json<{ models: unknown[] }>().models).toContainEqual({
      id: 'gpt-4.1-mini',
      label: 'GPT-4.1 mini',
      provider: 'openai',
      contextWindow: 1_047_576,
      maxOutput: 32_768,
      supportsTemperature: true,
      prices: { input: 0.4, cachedInput: 0.1, output: 1.6 },
    });
  });

  it('serves what the catalog holds, bar the tokenizer only the worker uses', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.json<{ models: unknown }>().models).toEqual(
      MODEL_CATALOG.map((model) => ({ ...model, tokenizer: undefined })),
    );
  });

  it('says which version of the catalog it is, with the hash of its content', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.json()).toMatchObject({ version: MODEL_CATALOG_VERSION, hash: MODEL_CATALOG_HASH });
  });

  it('names the default Model of each provider', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.json<{ defaultModels: unknown }>().defaultModels).toEqual(DEFAULT_MODELS);
  });

  it("lets only the caller's own cache keep the catalog for an hour", async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.headers['cache-control']).toBe('private, max-age=3600');
  });
});
