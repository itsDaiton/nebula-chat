import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODEL_IDS } from '@nebula-chat/contracts';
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

  it('leaves the tokenizer only the worker uses out of every Model', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    for (const model of res.json<{ models: object[] }>().models) {
      expect(model).not.toHaveProperty('tokenizer');
    }
  });

  it('says which Models are Retired, so the picker can show them unavailable', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });
    const models = res.json<{ models: { id: string; retired: boolean }[] }>().models;

    expect(models.find((model) => model.id === 'gpt-5')?.retired).toBe(true);
    expect(models.find((model) => model.id === 'gpt-6-luna')?.retired).toBe(false);
  });

  it('says which Models are Premium, so the picker can grey them out for a Metered user', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });
    const models = res.json<{ models: { id: string; premium: boolean }[] }>().models;

    expect(models.find((model) => model.id === 'claude-fable-5-2')?.premium).toBe(true);
    expect(models.find((model) => model.id === 'gpt-4o')?.premium).toBe(false);
  });

  it('says which Parameters each Model accepts', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });
    const models = res.json<{ models: { id: string; parameters: object }[] }>().models;

    expect(models.find((model) => model.id === 'gpt-4o')?.parameters).toEqual({
      temperature: { min: 0, max: 2 },
    });
    expect(models.find((model) => model.id === 'claude-opus-5-5')?.parameters).toEqual({
      effort: { levels: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'medium' },
    });
  });

  it("lets only the caller's own cache keep the catalog for an hour", async () => {
    const res = await app.inject({ method: 'GET', url: '/api/models' });

    expect(res.headers['cache-control']).toBe('private, max-age=3600');
  });
});
