import type { IncomingMessage, ServerResponse } from 'node:http';
import type * as BetterAuthNode from 'better-auth/node';
import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
  FastifySchema,
  onRequestAsyncHookHandler,
} from 'fastify';
import Fastify from 'fastify';
import { serializerCompiler } from 'fastify-zod-openapi';
import inject from 'light-my-request';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  errorEnvelopeSchema,
  ForbiddenError,
  INTERNAL_ERROR_ENVELOPE,
  NotFoundError,
  TwoFactorRequiredError,
  UnauthorizedError,
} from '@nebula-chat/errors';
import { errorHandler } from '@server/errors/error.handler';
import { createTestApp } from '@server/test/app';
import { jsonResponse } from '@server/utils/jsonResponse';
import { captureLogger, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import {
  adminSession,
  adminTrustedDeviceSession,
  adminWithout2FASession,
  bannedSession,
  guestSession,
  registeredSession,
  REGISTERED_USER_ID,
  unverifiedAdminSession,
  unverifiedSession,
} from '@server/test/session';

// @server/auth is the boundary to better-auth: faking it gives the gates a controllable
// session (ADR-0008) and the catch-all tests below a stand-in request `handler`.
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

type NodeHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

// Post-header failures need this: better-call's setResponse swallows a failing `auth.handler` body.
const adapterOverride = vi.hoisted(() => ({ current: undefined as NodeHandler | undefined }));
vi.mock('better-auth/node', async (importOriginal) => {
  const actual = await importOriginal<typeof BetterAuthNode>();
  return {
    ...actual,
    toNodeHandler: (...args: Parameters<typeof actual.toNodeHandler>): NodeHandler => {
      const real = actual.toNodeHandler(...args);
      return (req, res) => (adapterOverride.current ?? real)(req, res);
    },
  };
});

// No database in a unit test; also keeps the real pg Pool out of the process.
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));

import { auth } from '@server/auth';
import { env } from '@server/env';
import authGate from '@server/plugins/authGate.plugin';
import {
  requireAdmin,
  requireAuthentication,
  requireRegistered,
  requireVerified,
} from '@server/plugins/authGate/gates';
import { getSessionData } from '@server/plugins/authGate/sessionData';

const mockedGetSession = vi.mocked(auth.api.getSession);

// The gates read `req.headers` and rebind `req.log`/`reply.log`; downstream reads
// happen via `getSessionData`. Both loggers write to one in-memory capture, as
// Fastify's request and reply loggers share one destination.
const makeRequest = () => {
  const { logger, lines } = captureLogger();
  const req = { headers: {}, log: logger } as unknown as FastifyRequest;
  const reply = { log: logger } as unknown as FastifyReply;
  return { req, reply, lines };
};

const makeReq = (): FastifyRequest => makeRequest().req;

// The hooks carry a `this: FastifyInstance` context (Fastify binds it at
// registration); calling them directly needs a plain-function view.
const run = (
  hook: onRequestAsyncHookHandler,
  req: FastifyRequest,
  reply: FastifyReply = makeRequest().reply,
): Promise<unknown> =>
  (hook as unknown as (r: FastifyRequest, rep: FastifyReply) => Promise<unknown>)(req, reply);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('requireAuthentication', () => {
  it('attaches the resolved session to the request', async () => {
    mockedGetSession.mockResolvedValue(registeredSession() as never);
    const req = makeReq();

    await run(requireAuthentication, req);

    expect(getSessionData(req).user.isAnonymous).toBe(false);
  });

  it('throws UnauthorizedError when there is no session', async () => {
    mockedGetSession.mockResolvedValue(null);

    await expect(run(requireAuthentication, makeReq())).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('User binding', () => {
  it('binds the Registered user onto both the request and the reply logger', async () => {
    mockedGetSession.mockResolvedValue(registeredSession() as never);
    const { req, reply, lines } = makeRequest();

    await run(requireAuthentication, req, reply);
    req.log.info('from the handler');
    reply.log.info('from the completion hook');

    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toMatchObject({
        'user.id': REGISTERED_USER_ID,
        'nebula.user.kind': 'registered',
      });
    }
  });

  it('binds a Guest as nebula.user.kind guest', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
    const { req, reply, lines } = makeRequest();

    await run(requireAuthentication, req, reply);
    reply.log.info('done');

    expect(lines[0]?.['nebula.user.kind']).toBe('guest');
  });

  it('binds the user even when requireRegistered then rejects a Guest', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
    const { req, reply, lines } = makeRequest();

    await expect(run(requireRegistered, req, reply)).rejects.toBeInstanceOf(ForbiddenError);
    reply.log.info('the 403 completion line');

    expect(lines[0]?.['nebula.user.kind']).toBe('guest');
  });

  it('binds nothing when there is no session', async () => {
    mockedGetSession.mockResolvedValue(null);
    const { req, reply, lines } = makeRequest();

    await expect(run(requireAuthentication, req, reply)).rejects.toBeInstanceOf(UnauthorizedError);
    reply.log.info('the 401 completion line');

    expect(lines[0]).not.toHaveProperty('user.id');
  });
});

describe('requireRegistered', () => {
  it('passes a Registered user through', async () => {
    mockedGetSession.mockResolvedValue(registeredSession() as never);

    await expect(run(requireRegistered, makeReq())).resolves.toBeUndefined();
  });

  it('rejects a Guest with ForbiddenError', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);

    await expect(run(requireRegistered, makeReq())).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects an unauthenticated request with UnauthorizedError', async () => {
    mockedGetSession.mockResolvedValue(null);

    await expect(run(requireRegistered, makeReq())).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('requireVerified', () => {
  it('passes a Registered user with a verified email', async () => {
    mockedGetSession.mockResolvedValue(registeredSession() as never);

    await expect(run(requireVerified, makeReq())).resolves.toBeUndefined();
  });

  it.each([
    ['a Guest', guestSession],
    ['an unverified Registered user', unverifiedSession],
  ])('rejects %s with ForbiddenError', async (_who, session) => {
    mockedGetSession.mockResolvedValue(session() as never);

    await expect(run(requireVerified, makeReq())).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects an unauthenticated request with UnauthorizedError', async () => {
    mockedGetSession.mockResolvedValue(null);

    await expect(run(requireVerified, makeReq())).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('requireAdmin', () => {
  it('admits an Admin whose auth session passed two-factor', async () => {
    mockedGetSession.mockResolvedValue(adminSession() as never);
    const req = makeReq();

    await expect(run(requireAdmin, req)).resolves.toBeUndefined();
    expect(getSessionData(req).user.role).toBe('admin');
  });

  it('reads the auth session past the cookie cache, so a revoked role or a ban applies at once', async () => {
    mockedGetSession.mockResolvedValue(adminSession() as never);

    await run(requireAdmin, makeReq());

    expect(mockedGetSession).toHaveBeenCalledWith(
      expect.objectContaining({ query: { disableCookieCache: true } }),
    );
  });

  it.each([
    ['an Admin who never enrolled in two-factor', adminWithout2FASession],
    ['an Admin on a trusted-device auth session', adminTrustedDeviceSession],
  ])('asks %s for two-factor with TwoFactorRequired', async (_who, session) => {
    mockedGetSession.mockResolvedValue(session() as never);

    await expect(run(requireAdmin, makeReq())).rejects.toBeInstanceOf(TwoFactorRequiredError);
  });

  it.each([
    ['a Registered user', registeredSession],
    ['a Guest', guestSession],
    ['an unverified user', unverifiedSession],
    ['an Admin whose email is unverified', unverifiedAdminSession],
    ['a banned Admin', bannedSession],
  ])('answers %s with the not-found handler', async (_who, session) => {
    mockedGetSession.mockResolvedValue(session() as never);
    const reply = Object.assign(makeRequest().reply, { callNotFound: vi.fn() });

    await expect(run(requireAdmin, makeReq(), reply)).resolves.toBe(reply);
    expect(reply.callNotFound).toHaveBeenCalledOnce();
  });

  it('rejects an unauthenticated request with UnauthorizedError', async () => {
    mockedGetSession.mockResolvedValue(null);

    await expect(run(requireAdmin, makeReq())).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('getSessionData', () => {
  it('throws UnauthorizedError when no gate has attached a session', () => {
    expect(() => getSessionData(makeReq())).toThrow(UnauthorizedError);
  });
});

/**
 * Breached-password rejection (ticket Testing item 4).
 *
 * LIMITATION: the actual Have I Been Pwned rejection is better-auth's own
 * behavior (the `haveIBeenPwned` plugin configured in `@nebula-chat/auth`). Truly
 * exercising it means a real better-auth instance signing up against a live
 * Postgres adapter AND an outbound HTTP call to the HIBP range API — both barred
 * by ADR-0008 (no database, no network) and owned by the lib, not this wiring.
 * That end-to-end assertion is therefore covered in `libs/auth`, not here, and is
 * NOT faked into a green server test.
 *
 * What the server layer owns — and what these tests cover — is the mount: the
 * catch-all delegates the raw request/response to better-auth's handler (with
 * Fastify's JSON body parser disabled so the handler reads the raw body) and
 * streams the handler's response back verbatim. A breached-password 400 from
 * better-auth thus reaches the client unchanged; so would any other auth response.
 */
describe('auth catch-all route delegation (GET|POST /api/auth/*)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Stand in for better-auth's handler: echo a HIBP-style rejection for a
    // sign-up carrying a breached password, mirroring what the real plugin emits.
    (auth as { handler: unknown }).handler = async (req: Request): Promise<Response> => {
      const body = (await req.json().catch(() => ({}))) as { password?: string };
      if (body.password === 'password123') {
        return new Response(
          JSON.stringify({ code: 'PASSWORD_COMPROMISED', message: 'Password compromised.' }),
          { status: 400, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('mounts POST /api/auth/* and returns the handler response verbatim (breached password → 400)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      payload: { email: 'a@b.com', password: 'password123', name: 'A' },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code: 'PASSWORD_COMPROMISED' });
  });

  it('passes an acceptable sign-up through to the handler (raw body reaches better-auth)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-up/email',
      payload: { email: 'a@b.com', password: 'a-very-unique-passphrase', name: 'A' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
  });

  // `nebula login` (NEB-563): the device flow is better-auth's own, reached through the catch-all.
  it.each([
    ['POST', '/api/auth/device/code'],
    ['POST', '/api/auth/device/token'],
    ['GET', '/api/auth/device?user_code=WDJB-MJHT'],
    ['POST', '/api/auth/device/approve'],
    ['POST', '/api/auth/device/deny'],
  ] as const)('passes the device flow %s %s through to the handler', async (method, url) => {
    const res = await app.inject({ method, url, ...(method === 'POST' && { payload: {} }) });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true });
  });
});

describe('auth catch-all blocks the admin plugin (ADR-0027 §6)', () => {
  let app: FastifyInstance;
  const originalHandler = (auth as { handler: unknown }).handler;

  afterEach(() => {
    adapterOverride.current = undefined;
    (auth as { handler: unknown }).handler = originalHandler;
  });

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each([
    ['POST', '/api/auth/admin/list-users'],
    ['GET', '/api/auth/admin/list-users?limit=1'],
    ['POST', '/api/auth/admin/impersonate-user'],
    ['POST', '/api/auth/Admin/set-role'],
    ['POST', '/api/auth/%61dmin/ban-user'],
    ['POST', '/api/auth//admin/ban-user'],
  ] as const)(
    'answers %s %s with the typed NotFound without reaching better-auth',
    async (method, url) => {
      const handler = vi.fn<NodeHandler>();
      adapterOverride.current = handler;

      const res = await app.inject(
        method === 'POST' ? { method, url, payload: {} } : { method, url },
      );

      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ success: false, error: 'NotFound' });
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it('still passes a path that only starts with the letters admin', async () => {
    (auth as { handler: unknown }).handler = async (): Promise<Response> =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

    const res = await app.inject({ method: 'POST', url: '/api/auth/administrator', payload: {} });

    expect(res.statusCode).toBe(200);
  });

  // `app.inject` resolves dot segments before Fastify sees them; a real socket hands over the raw path, as this does.
  const injectRaw = (method: 'GET' | 'POST', url: string) =>
    inject(
      (req, res) => {
        req.url = url;
        app.routing(req, res);
      },
      { method, url: '/', ...(method === 'POST' && { payload: {} }) },
    );

  // better-auth resolves dot segments as the WHATWG URL parser does, so each of these names the plugin.
  it.each(
    [
      '/api/auth/x/../admin/set-role',
      '/api/auth/x/%2e%2e/admin/ban-user',
      '/api/auth/x/%2E%2E/admin/unban-user',
      '/api/auth/./admin/list-users',
      '/api/auth/%2e/admin/remove-user',
      '/api/auth/x/%2e%2E/Admin/create-user',
    ].flatMap((url) => [['GET', url] as const, ['POST', url] as const]),
  )(
    'answers raw %s %s with the same NotFound without reaching better-auth',
    async (method, url) => {
      const handler = vi.fn<NodeHandler>();
      adapterOverride.current = handler;

      const res = await injectRaw(method, url);

      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual(new NotFoundError('Route').toEnvelope());
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['GET', '/api/auth/get-session?callbackURL=../admin/list-users'],
    ['GET', '/api/auth/admin/../get-session'],
    ['POST', '/api/auth/x/../sign-in/email'],
  ] as const)('still passes raw %s %s, which resolves outside the plugin', async (method, url) => {
    const handler = vi.fn<NodeHandler>(async (_req, res) => {
      res.writeHead(200).end();
    });
    adapterOverride.current = handler;

    const res = await injectRaw(method, url);

    expect(res.statusCode).toBe(200);
    expect(handler).toHaveBeenCalledOnce();
  });
});

/**
 * The hijacked catch-all writes straight to the raw response, so the CORS headers
 * `@fastify/cors` buffered on the reply only reach the client if the route forwards
 * them. `/health` is the reference: a normal route, flushed by `reply.send`.
 */
describe('auth catch-all CORS (GET|POST /api/auth/*)', () => {
  const allowedOrigin = env.CLIENT_URL;
  const sessionCookie = 'better-auth.session_token=abc; Path=/; HttpOnly';
  const allowedCorsHeaders = {
    'access-control-allow-origin': allowedOrigin,
    'access-control-allow-credentials': 'true',
    vary: 'Origin',
  };
  let app: FastifyInstance;

  beforeAll(async () => {
    // Stand in for a better-auth sign-in: a JSON body plus a session cookie.
    (auth as { handler: unknown }).handler = async (): Promise<Response> =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'set-cookie': sessionCookie },
      });
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    adapterOverride.current = undefined;
  });

  const pickCorsHeaders = (headers: Record<string, unknown>) => ({
    'access-control-allow-origin': headers['access-control-allow-origin'],
    'access-control-allow-credentials': headers['access-control-allow-credentials'],
    vary: headers['vary'],
  });

  it.each(['GET', 'POST'] as const)(
    'answers %s from an allowed origin with the same CORS headers as /health',
    async (method) => {
      const health = await app.inject({
        method: 'GET',
        url: '/health',
        headers: { origin: allowedOrigin },
      });
      const res = await app.inject({
        method,
        url: '/api/auth/get-session',
        headers: { origin: allowedOrigin },
      });

      expect(res.statusCode).toBe(200);
      expect(pickCorsHeaders(res.headers)).toEqual(allowedCorsHeaders);
      expect(pickCorsHeaders(res.headers)).toEqual(pickCorsHeaders(health.headers));
    },
  );

  it('adds no access-control-allow-* headers for a disallowed origin', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/anonymous',
      headers: { origin: 'https://attacker.example' },
      payload: {},
    });

    // The mutation Origin check refuses it before better-auth runs.
    expect(res.statusCode).toBe(403);
    expect(Object.keys(res.headers).filter((name) => name.startsWith('access-control-'))).toEqual(
      [],
    );
  });

  it('passes a request with no Origin through unchanged', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/anonymous',
      payload: {},
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
  });

  it("keeps better-auth's own headers alongside the CORS ones", async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/anonymous',
      headers: { origin: allowedOrigin },
      payload: {},
    });

    expect(res.headers).toMatchObject({
      'set-cookie': [sessionCookie],
      'content-type': 'application/json',
      ...allowedCorsHeaders,
    });
  });

  it('answers a preflight from an allowed origin without reaching better-auth', async () => {
    const handler = vi.fn<NodeHandler>();
    adapterOverride.current = handler;

    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/auth/sign-in/anonymous',
      headers: {
        origin: allowedOrigin,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers).toMatchObject({
      'access-control-allow-origin': allowedOrigin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET, HEAD, POST, PUT, DELETE, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      'access-control-max-age': '86400',
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps the CORS headers on the 500 written when better-auth throws', async () => {
    adapterOverride.current = async () => {
      throw new Error('better-auth failed');
    };

    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/sign-in/anonymous',
      headers: { origin: allowedOrigin },
      payload: {},
    });

    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual(INTERNAL_ERROR_ENVELOPE);
    expect(pickCorsHeaders(res.headers)).toEqual(allowedCorsHeaders);
  });
});

describe('auth catch-all failure (better-auth throws)', () => {
  const { logger, lines } = captureLogger();
  // ioredis's offline-queue error: what the rate limiter's Redis store throws with Redis down.
  const redisDown = new Error("Stream isn't writeable and enableOfflineQueue options is false");
  let app: FastifyInstance;

  beforeAll(async () => {
    (auth as { handler: unknown }).handler = async (): Promise<Response> => {
      throw redisDown;
    };
    app = await createTestApp({ logger });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    lines.length = 0;
    adapterOverride.current = undefined;
  });

  const signIn = () =>
    app.inject({ method: 'POST', url: '/api/auth/sign-in/anonymous', payload: {} });

  it('answers 500 with the Internal error envelope instead of hanging', async () => {
    const res = await signIn();

    expect(res.statusCode).toBe(500);
    expect(res.headers['content-type']).toBe('application/json; charset=utf-8');
    expect(res.json()).toEqual(INTERNAL_ERROR_ENVELOPE);
  });

  it('logs the failure once, as http.request.failed', async () => {
    await signIn();

    expect(lines.filter((line) => line.level >= LEVEL.error)).toEqual([
      expect.objectContaining({
        level: LEVEL.error,
        'event.name': 'http.request.failed',
        'nebula.component': 'http',
        'error.type': 'Internal',
        'http.request.method': 'POST',
        'url.path': '/api/auth/sign-in/anonymous',
        'http.response.status_code': 500,
        err: expect.objectContaining({ message: redisDown.message }),
      }),
    ]);
  });

  it('names the failure on the request completion line', async () => {
    await signIn();

    expect(eventLines(lines, 'http.request.completed')).toEqual([
      expect.objectContaining({ 'http.response.status_code': 500, 'error.type': 'Internal' }),
    ]);
  });

  it('drops headers the handler set before it threw', async () => {
    adapterOverride.current = async (_req, res) => {
      res.setHeader('set-cookie', 'better-auth.session_token=half-built');
      throw redisDown;
    };

    const res = await signIn();

    expect(res.statusCode).toBe(500);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.json()).toEqual(INTERNAL_ERROR_ENVELOPE);
  });

  it('drops the connection when the handler fails after the headers are sent', async () => {
    adapterOverride.current = async (_req, res) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.write('{"partial":');
      throw redisDown;
    };

    await expect(signIn()).rejects.toMatchObject({ code: 'LIGHT_ECONNRESET' });
    expect(eventLines(lines, 'http.request.failed')).toEqual([
      expect.objectContaining({ 'error.type': 'Internal', 'http.response.status_code': 200 }),
    ]);
  });
});

const ok = () => ({ ok: true });

describe('Access level boot check', () => {
  it('refuses a route with no level, naming the method and URL', async () => {
    const app = Fastify();
    await app.register(authGate);
    app.register(async (child) => {
      child.get('/forgotten', ok);
    });

    await expect(app.ready()).rejects.toThrow(/GET \/forgotten must declare an Access level/);
  });

  it('refuses a route in an encapsulated child scope', async () => {
    const app = Fastify();
    await app.register(authGate);
    app.register(async (child) => {
      child.register(async (grandchild) => {
        grandchild.post('/nested', ok);
      });
    });

    await expect(app.ready()).rejects.toThrow(/POST \/nested/);
  });

  it('refuses an unknown level', async () => {
    const app = Fastify();
    await app.register(authGate);
    app.register(async (child) => {
      // @ts-expect-error an unknown level is a compile error in a route file too
      child.get('/odd', { config: { access: 'superuser' } }, ok);
    });

    await expect(app.ready()).rejects.toThrow(/GET \/odd.*superuser/);
  });

  it('treats the docs routes as public', async () => {
    const app = Fastify();
    await app.register(authGate);
    await app.register(async (child) => {
      child.get('/docs/static/index.css', ok);
    });
    await app.ready();

    expect((await app.inject('/docs/static/index.css')).statusCode).toBe(200);
  });
});

describe('Access level gates', () => {
  const app = Fastify();
  // The gate adds Zod error responses to a route's schema, which only this serializer can build.
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);
  const bodyRoute = (access: 'user' | 'registered' | 'admin') =>
    app.post(
      `/${access}`,
      {
        config: { access },
        schema: {
          body: { type: 'object', required: ['x'], properties: { x: { type: 'string' } } },
        },
      },
      ok,
    );

  const ready = (async () => {
    await app.register(authGate);
    bodyRoute('user');
    bodyRoute('registered');
    bodyRoute('admin');
    app.get('/public', { config: { access: 'public' } }, ok);
    app.get('/operator', { config: { access: 'operator' } }, ok);
    await app.ready();
  })();

  const status = async (url: string, session: unknown, init: object = {}) => {
    await ready;
    mockedGetSession.mockResolvedValue(session as never);
    return (await app.inject({ url, method: 'POST', payload: {}, ...init })).statusCode;
  };

  it('answers public to anyone', async () => {
    await ready;
    mockedGetSession.mockResolvedValue(null);

    expect((await app.inject('/public')).statusCode).toBe(200);
  });

  it.each([
    ['user', null, 401],
    ['user', guestSession(), 200],
    ['registered', null, 401],
    ['registered', guestSession(), 403],
    ['registered', registeredSession(), 200],
    ['admin', registeredSession(), 404],
    ['admin', guestSession(), 404],
    ['admin', bannedSession(), 404],
    ['admin', unverifiedAdminSession(), 404],
    ['admin', adminWithout2FASession(), 403],
    ['admin', adminTrustedDeviceSession(), 403],
    ['admin', adminSession(), 200],
  ])('%s answers a session %#: %i', async (level, session, expected) => {
    expect(await status(`/${level}`, session, { payload: { x: 'valid' } })).toBe(expected);
  });

  it.each(['user', 'registered', 'admin'])(
    'turns an anonymous caller with an invalid body away with 401 on %s, not 400',
    async (level) => {
      expect(await status(`/${level}`, null)).toBe(401);
    },
  );

  it('still validates the body once the gate has passed', async () => {
    expect(await status('/user', guestSession())).toBe(400);
  });

  it('answers a signed-in non-Admin on admin with the body of an unknown route', async () => {
    await ready;
    mockedGetSession.mockResolvedValue(registeredSession() as never);

    const denied = await app.inject({ url: '/admin', method: 'POST', payload: { x: 'v' } });
    const unknown = await app.inject({ url: '/nope', method: 'POST', payload: { x: 'v' } });

    expect(denied.statusCode).toBe(404);
    expect(denied.body).toBe(unknown.body.replace('/nope', '/admin'));
  });

  it('operator admits only the operator token; every other case is a 404', async () => {
    await ready;
    const token = env.OPERATOR_TOKEN;
    const get = async (authorization?: string) =>
      (await app.inject({ url: '/operator', headers: authorization ? { authorization } : {} }))
        .statusCode;

    expect(await get(`Bearer ${token}`)).toBe(200);
    expect(await get('Bearer wrong-token')).toBe(404);
    expect(await get(`Basic ${token}`)).toBe(404);
    expect(await get()).toBe(404);
    env.OPERATOR_TOKEN = undefined;
    expect(await get(`Bearer ${token}`)).toBe(404);
    env.OPERATOR_TOKEN = token;
  });

  it('runs the gate once on the HEAD route Fastify derives from a GET', async () => {
    await ready;
    mockedGetSession.mockClear();
    mockedGetSession.mockResolvedValue(guestSession() as never);
    const head = Fastify();
    await head.register(authGate);
    head.get('/h', { config: { access: 'user' } }, ok);
    await head.ready();

    await head.inject({ url: '/h', method: 'HEAD' });

    expect(mockedGetSession).toHaveBeenCalledTimes(1);
  });
});

describe('documenting a route from its Access level', () => {
  const ADMIN_SENTENCE = 'Requires an Admin whose auth session passed two-factor authentication.';

  // The schemas the gate leaves on each route, read by a hook registered after it.
  const schemasOf = async (schema: FastifySchema) => {
    const app = Fastify();
    app.setSerializerCompiler(serializerCompiler);
    await app.register(authGate);
    const seen: FastifySchema[] = [];
    app.addHook('onRoute', (route) => {
      if (route.url === '/doc' && route.schema) seen.push(route.schema);
    });
    app.get('/doc', { config: { access: 'admin' }, schema }, ok);
    await app.ready();
    await app.close();
    return seen;
  };

  it("adds the level's error responses and closing sentence", async () => {
    const [schema] = await schemasOf({ description: 'Does a thing.' });

    expect(Object.keys(schema?.response as object)).toEqual(['401', '403', '500']);
    expect(schema?.description).toBe(`Does a thing. ${ADMIN_SENTENCE}\n\nAccess: admin`);
  });

  it('keeps a response the route declares for a status', async () => {
    const own = jsonResponse('Mine', errorEnvelopeSchema);

    const [schema] = await schemasOf({ description: 'Does a thing.', response: { 401: own } });

    expect((schema?.response as Record<string, unknown>)['401']).toBe(own);
  });

  it('documents the HEAD route Fastify derives from a GET once, not twice', async () => {
    const schemas = await schemasOf({ description: 'Does a thing.' });

    expect(schemas.length).toBeGreaterThan(1);
    for (const schema of schemas) {
      expect(schema.description?.split(ADMIN_SENTENCE)).toHaveLength(2);
    }
  });

  it('builds a response object per route, so no two routes share one', async () => {
    const [first] = await schemasOf({});
    const [second] = await schemasOf({});

    expect((first?.response as Record<string, unknown>)['500']).not.toBe(
      (second?.response as Record<string, unknown>)['500'],
    );
  });
});
