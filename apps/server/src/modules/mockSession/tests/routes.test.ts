import { fromPartial } from '@total-typescript/shoehorn';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockMode } from '@nebula-chat/contracts';
import { createTestApp } from '@server/test/app';
import {
  ADMIN_USER_ID,
  adminSession,
  adminTrustedDeviceSession,
  adminWithout2FASession,
  bannedSession,
  guestSession,
  registeredSession,
  unverifiedAdminSession,
} from '@server/test/session';

vi.mock('@server/modules/session/repository', () => ({
  sessionRepository: { create: vi.fn() },
}));
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));
vi.mock('@server/redis', () => ({
  redis: { connection: {}, pubsub: { publish: vi.fn(async () => 1) } },
  closeRedis: vi.fn(async () => undefined),
}));
vi.mock('@server/queue/queues', () => ({ closeQueue: vi.fn(async () => undefined) }));

import { auth } from '@server/auth';
import { env } from '@server/env';
import { sessionRepository } from '@server/modules/session/repository';

const mockedGetSession = vi.mocked(auth.api.getSession);
const create = vi.mocked(sessionRepository.create);

let app: FastifyInstance;
beforeAll(async () => {
  app = await createTestApp();
});
afterAll(() => app.close());

beforeEach(() => {
  vi.clearAllMocks();
  create.mockImplementation(async (data) =>
    fromPartial({
      ...data,
      id: '11111111-1111-4111-8111-111111111111',
      createdAt: new Date(),
      archived: false,
      archivedAt: null,
      messageCount: 0,
      parameters: {},
    }),
  );
});
afterEach(() => {
  env.MOCK_MODE = 'off';
});

const as = (session: unknown, mode: MockMode) => {
  mockedGetSession.mockResolvedValue(session as never);
  env.MOCK_MODE = mode;
};

let nextIp = 0;
const createSession = (payload: object) =>
  app.inject({
    method: 'POST',
    url: '/api/sessions',
    payload: { title: 'A session', ...payload },
    remoteAddress: `10.2.0.${nextIp++ % 256}`,
  });
const getOptions = async () =>
  (await app.inject({ method: 'GET', url: '/api/mock-session' })).json();

const NOT_ACTING_ADMINS = [
  ['a User', registeredSession],
  ['a Guest', guestSession],
  ['an Admin who never set up a second factor', adminWithout2FASession],
  ['an Admin signed in without the second factor', adminTrustedDeviceSession],
  ['a banned Admin', bannedSession],
  ['an unverified Admin', unverifiedAdminSession],
] as const;

const SCENARIOS = [
  {
    id: 'direct-reply',
    label: 'Normal reply',
    replyMode: 'direct',
    prompt: 'Show me a normal reply',
  },
  { id: 'run', label: 'Normal Run', replyMode: 'run', prompt: 'Show me a normal Run' },
  {
    id: 'run-web',
    label: 'Web research',
    replyMode: 'run',
    prompt: 'Show me a Run that searches the web',
  },
  {
    id: 'run-question',
    label: 'Clarifying question',
    replyMode: 'run',
    prompt: 'Show me a Run that asks me a question',
  },
  {
    id: 'run-partial',
    label: 'One failing Agent',
    replyMode: 'run',
    prompt: 'Show me a Run with a failing Agent',
  },
  {
    id: 'run-failed',
    label: 'Failed Run',
    replyMode: 'run',
    prompt: 'Show me a Run that fails',
  },
];

describe('with MOCK_MODE off', () => {
  it.each([['an acting Admin', adminSession] as const, ...NOT_ACTING_ADMINS])(
    'refuses %s, and offers them nothing',
    async (_who, session) => {
      as(session(), 'off');

      const res = await createSession({ mock: true });

      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ error: 'Forbidden' });
      expect(create).not.toHaveBeenCalled();
      expect(await getOptions()).toEqual({ allowed: false, only: false, scenarios: [] });
    },
  );
});

describe('with MOCK_MODE admin', () => {
  it('lets an acting Admin create one, and lists the scenarios', async () => {
    as(adminSession(), 'admin');

    const res = await createSession({ mock: true });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ mock: true });
    expect(create).toHaveBeenCalledWith(
      { title: 'A session', replyMode: 'direct', mock: true },
      ADMIN_USER_ID,
    );
    expect(await getOptions()).toEqual({ allowed: true, only: false, scenarios: SCENARIOS });
  });

  it.each(NOT_ACTING_ADMINS)('refuses %s, and offers them nothing', async (_who, session) => {
    as(session(), 'admin');

    expect((await createSession({ mock: true })).statusCode).toBe(403);
    expect(create).not.toHaveBeenCalled();
    expect(await getOptions()).toEqual({ allowed: false, only: false, scenarios: [] });
  });

  it('reads past the cookie cache, so a revoked Admin is refused at once', async () => {
    env.MOCK_MODE = 'admin';
    mockedGetSession.mockImplementation((async ({ query }: { query?: object }) =>
      query ? registeredSession() : adminSession()) as never);

    expect((await createSession({ mock: true })).statusCode).toBe(403);
  });

  it('leaves a Session real unless a mock one was asked for', async () => {
    as(adminSession(), 'admin');

    expect((await createSession({})).json()).toMatchObject({ mock: false });
  });
});

describe('with MOCK_MODE only', () => {
  it.each([['an acting Admin', adminSession] as const, ...NOT_ACTING_ADMINS])(
    'makes the Session of %s mock without being asked',
    async (_who, session) => {
      as(session(), 'only');

      const res = await createSession({});

      expect(res.statusCode).toBe(201);
      expect(res.json()).toMatchObject({ mock: true });
      expect(await getOptions()).toEqual({ allowed: true, only: true, scenarios: SCENARIOS });
    },
  );
});

it('creates a Mock Session with Runs', async () => {
  as(adminSession(), 'admin');

  const res = await createSession({ mock: true, replyMode: 'run' });

  expect(res.statusCode).toBe(201);
  expect(res.json()).toMatchObject({ mock: true, replyMode: 'run' });
});

it('answers the options only to a signed-in caller', async () => {
  as(null, 'only');

  expect((await app.inject({ method: 'GET', url: '/api/mock-session' })).statusCode).toBe(401);
});
