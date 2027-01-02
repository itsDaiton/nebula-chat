import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';

vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

let app: FastifyInstance;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

describe('GET /health', () => {
  it('reports liveness with the current time, to a caller with no session', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string; timestamp: string }>().status).toBe('ok');
    expect(Number.isNaN(Date.parse(res.json<{ timestamp: string }>().timestamp))).toBe(false);
  });
});

describe('GET /', () => {
  it('serves a welcome message, to a caller with no session', async () => {
    const res = await app.inject({ method: 'GET', url: '/' });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ message: string }>().message).toContain('Nebula Chat');
  });
});
