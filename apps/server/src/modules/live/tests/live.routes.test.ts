import { LIVE_CLOSE_MAX_LIFETIME, LIVE_CLOSE_REVOKED } from '@nebula-chat/contracts';
import { captureLogger, eventLines } from '@nebula-chat/otel/testing';
import { liveChannel, serializeLiveMessage } from '@nebula-chat/redis';
import type { FastifyInstance } from 'fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';
import type { createMemoryPubSub } from '@server/test/memoryPubSub';
import { REGISTERED_USER_ID, guestSession, registeredSession } from '@server/test/session';

vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));
vi.mock('@server/queue/queues', () => ({ closeQueue: vi.fn(async () => undefined) }));
vi.mock('@server/redis', async () => {
  const { createMemoryPubSub } = await import('@server/test/memoryPubSub.js');
  return { redis: createMemoryPubSub(), closeRedis: vi.fn(async () => undefined) };
});

import { auth } from '@server/auth';
import { env } from '@server/env';
import { openLiveSockets } from '@server/modules/live/live.metrics';
import { liveService } from '@server/modules/live/live.service';
import { redis } from '@server/redis';

const mockedGetSession = vi.mocked(auth.api.getSession);
const subscribers = () =>
  (redis as unknown as ReturnType<typeof createMemoryPubSub>).subscribers(CHANNEL);

const HEARTBEAT_MS = 30_000;
const HOUR_MS = 60 * 60 * 1000;
const CHANNEL = liveChannel(REGISTERED_USER_ID);

let app: FastifyInstance;
const capture = captureLogger('debug');
let nextAddress = 0;

type OpenOptions = { origin?: string; ip?: string; answersPings?: boolean; on?: FastifyInstance };

/** Opens the Live channel as a browser does; an injected socket answers pings only when told to. */
const open = async ({
  origin = env.CLIENT_URL,
  ip = `192.0.2.${++nextAddress}`,
  answersPings = true,
  on = app,
}: OpenOptions = {}) => {
  const received: string[] = [];
  const closed = vi.fn();
  const socket = await on.injectWS(
    '/api/live',
    { headers: { ...(origin && { origin }), 'cf-connecting-ip': ip } },
    {
      onInit: (ws) => {
        ws.on('message', (data) => received.push((data as Buffer).toString()));
        ws.on('close', (code) => closed(code));
        if (answersPings) ws.on('ping', () => ws.pong());
      },
    },
  );
  return { socket, received, closed };
};

const publish = (event: string) =>
  redis.pubsub.publish(CHANNEL, serializeLiveMessage({ kind: 'event', event }));

const serverSockets = () => [...app.websocketServer.clients];

/** Closes the socket as a tab does. An injected stream never ends by itself, so the server's side is cut once it has the close. */
const closeTab = async ({ socket }: Awaited<ReturnType<typeof open>>) => {
  socket.close(1000);
  await vi.waitFor(() => expect(serverSockets()[0]?.readyState).toBe(socket.CLOSING));
  serverSockets()[0]?.terminate();
};

const fakeTimers = () =>
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });

beforeAll(async () => {
  app = await createTestApp({ logger: capture.logger });
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  mockedGetSession.mockResolvedValue(registeredSession());
  capture.lines.length = 0;
});

afterEach(async () => {
  vi.useRealTimers();
  for (const socket of serverSockets()) socket.terminate();
  await vi.waitFor(() => expect(serverSockets()).toEqual([]));
});

describe('GET /api/live', () => {
  it.each([
    ['a Registered user', registeredSession],
    ['a Guest', guestSession],
  ])('opens a socket for %s', async (_who, session) => {
    mockedGetSession.mockResolvedValue(session());

    const { socket } = await open();

    expect(socket.readyState).toBe(socket.OPEN);
  });

  it('refuses a caller with no auth session with 401', async () => {
    mockedGetSession.mockResolvedValue(null);

    await expect(open()).rejects.toThrow('Unexpected server response: 401');
  });

  it('refuses a revoked auth session with 401, even while the cookie cache still holds it', async () => {
    mockedGetSession.mockImplementation((async ({ query }: { query?: object }) =>
      query && 'disableCookieCache' in query ? null : registeredSession()) as never);

    await expect(open()).rejects.toThrow('Unexpected server response: 401');
  });

  it.each([
    ['a foreign Origin', 'https://evil.example'],
    ['no Origin', ''],
  ])('refuses %s with 403', async (_what, origin) => {
    await expect(open({ origin })).rejects.toThrow('Unexpected server response: 403');
  });

  it('refuses the 61st upgrade a minute from one address with 429', async () => {
    for (let i = 0; i < 60; i++) await open({ ip: '198.51.100.1' });

    await expect(open({ ip: '198.51.100.1' })).rejects.toThrow('Unexpected server response: 429');
  });

  it('answers a plain request with 404', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/live',
      headers: { origin: env.CLIENT_URL },
    });

    expect(res.statusCode).toBe(404);
  });

  it('forwards an event of the User, and stops listening once the socket closes', async () => {
    const tab = await open();

    await publish('changed');
    await vi.waitFor(() => expect(tab.received).toEqual(['changed']));

    await closeTab(tab);
    await vi.waitFor(() => expect(subscribers()).toBe(0));
  });

  it('closes a revoked User’s socket with 4401 and tells it nothing else', async () => {
    const { closed, received } = await open();

    liveService.revoke(REGISTERED_USER_ID, capture.logger);

    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith(LIVE_CLOSE_REVOKED));
    expect(received).toEqual([]);
  });

  it('closes a socket whose channel could not be subscribed, so the tab tries again', async () => {
    vi.spyOn(redis.pubsub, 'subscribe').mockRejectedValueOnce(new Error('down'));

    const { closed } = await open();

    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith(1011));
    expect(eventLines(capture.lines, 'live.subscribe.failed')).toHaveLength(1);
  });

  it('terminates a socket that left the previous ping unanswered', async () => {
    fakeTimers();
    const { closed } = await open({ answersPings: false });

    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    expect(closed).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith(1006));
  });

  it('keeps a socket that answers for an hour, then closes it with 4000', async () => {
    fakeTimers();
    const { closed } = await open();

    for (let elapsed = HEARTBEAT_MS; elapsed < HOUR_MS; elapsed += HEARTBEAT_MS) {
      await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
      await new Promise((resolve) => setImmediate(resolve));
    }
    expect(closed).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith(LIVE_CLOSE_MAX_LIFETIME));
  });

  it('closes open sockets with 1001 when the server shuts down', async () => {
    const closing = await createTestApp();
    const { closed } = await open({ on: closing });
    fakeTimers();

    const shutdown = closing.close();
    // An injected stream is a straggler: it is cut after the grace period.
    await vi.advanceTimersByTimeAsync(2_000);
    await shutdown;

    expect(closed).toHaveBeenCalledWith(1001);
    expect(subscribers()).toBe(0);
  });

  it('counts a socket while it is open', async () => {
    const add = vi.spyOn(openLiveSockets, 'add');

    const tab = await open();
    expect(add.mock.calls).toEqual([[1]]);

    await closeTab(tab);
    await vi.waitFor(() => expect(add.mock.calls).toEqual([[1], [-1]]));
  });

  it('logs the open and the close with the User, the close code and the lifetime', async () => {
    await closeTab(await open());

    await vi.waitFor(() =>
      expect(eventLines(capture.lines, 'live.socket.closed')).toEqual([
        expect.objectContaining({
          'user.id': REGISTERED_USER_ID,
          'nebula.live.close_code': 1000,
          'nebula.duration_ms': expect.any(Number) as number,
        }),
      ]),
    );
    expect(eventLines(capture.lines, 'live.socket.opened')).toEqual([
      expect.objectContaining({ 'user.id': REGISTERED_USER_ID }),
    ]);
  });
});
