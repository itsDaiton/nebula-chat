import { SESSION_TITLE_MAX_LENGTH } from '@nebula-chat/contracts';
import { fromPartial } from '@total-typescript/shoehorn';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from '@server/test/app';
import { REGISTERED_USER_ID, guestSession, registeredSession } from '@server/test/session';

// ADR-0008: only the repository layer is faked. Routing, Zod validation, the
// error handler and the hook chain are all the real thing.
vi.mock('@server/modules/session/session.repository', () => ({
  sessionRepository: {
    create: vi.fn(),
    findById: vi.fn(),
    findAll: vi.fn(),
    search: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
    rename: vi.fn(),
  },
}));

// No database in a unit test; this also keeps the real pg Pool out of the
// process, whose end() throws on a second app close.
vi.mock('@server/db', () => ({ db: {}, closeDb: vi.fn(async () => undefined) }));

// The create route is `user` level; faking `@server/auth` lets the
// test authenticate without a real better-auth instance (ADR-0008).
vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

// @server/redis is the boundary to Redis: each Session's in-flight reply stream lives in memory.
vi.mock('@server/redis', () => ({
  redis: { connection: {}, close: vi.fn(async () => undefined) },
  closeRedis: vi.fn(async () => undefined),
}));

vi.mock('@server/modules/stream/stream.repository', async () => {
  const { streamRepositoryFake } = await import('@server/test/memoryReplyStreams.js');
  return { streamRepository: streamRepositoryFake };
});

vi.mock('@server/modules/run/run.repository', () => ({
  runRepository: { findWaiting: vi.fn(async () => []), countCompletedSteps: vi.fn(async () => 0) },
}));

vi.mock('@server/queue/clarifyingQuestionTimeout', () => ({
  promoteClarifyingQuestionTimeout: vi.fn(async () => undefined),
}));
vi.mock('@server/queue/queues', () => ({ closeQueue: vi.fn(async () => undefined) }));

import { runRepository } from '@server/modules/run/run.repository';
import { promoteClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';
import { auth } from '@server/auth';
import { replyStreams } from '@server/test/memoryReplyStreams';
import { sessionRepository } from '@server/modules/session/session.repository';

const repo = vi.mocked(sessionRepository);
const mockedGetSession = vi.mocked(auth.api.getSession);

const SESSION_ID = '11111111-1111-4111-8111-111111111111';

// Only the fields the response schema serialises. `fromPartial` is applied at
// each mock call site, where the target row type can be inferred.
const aSession = (overrides: Record<string, unknown> = {}) => ({
  id: SESSION_ID,
  title: 'A session',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  ...overrides,
});

let app: FastifyInstance;

// Built once per file: app construction is the expensive part, and nothing in
// these tests mutates the instance.
beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  replyStreams.reset();
  // Default: an authenticated Registered user, so the gated create route passes.
  mockedGetSession.mockResolvedValue(registeredSession() as never);
});

describe('POST /api/sessions', () => {
  it('creates a Run Session for a Registered user and returns its replyMode', async () => {
    repo.create.mockResolvedValue(fromPartial(aSession({ replyMode: 'run' })));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session', replyMode: 'run' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ replyMode: 'run' });
    expect(repo.create).toHaveBeenCalledWith(
      { title: 'A session', replyMode: 'run' },
      REGISTERED_USER_ID,
    );
  });

  it('refuses a Guest asking for a Run Session with 403 and creates nothing', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session', replyMode: 'run' },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ success: false, error: 'Forbidden' });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('lets a Guest create a Direct reply Session', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
    repo.create.mockResolvedValue(fromPartial(aSession()));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(201);
  });

  it('rejects an unknown replyMode with 400', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session', replyMode: 'deep' },
    });

    expect(res.statusCode).toBe(400);
  });

  it("creates a session owned by the auth session's user and responds 201", async () => {
    repo.create.mockResolvedValue(fromPartial(aSession()));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ id: SESSION_ID, title: 'A session' });
    // The owner is taken from the session, never the request body.
    expect(repo.create).toHaveBeenCalledWith(
      { title: 'A session', replyMode: 'direct' },
      REGISTERED_USER_ID,
    );
  });

  it('rejects an unauthenticated create with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(401);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('serialises createdAt as an ISO string', async () => {
    repo.create.mockResolvedValue(fromPartial(aSession()));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.json().createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('strips a field the response schema does not declare', async () => {
    repo.create.mockResolvedValue(fromPartial(aSession({ userId: REGISTERED_USER_ID })));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({
      id: SESSION_ID,
      title: 'A session',
      createdAt: '2026-01-01T00:00:00.000Z',
      archived: false,
      archivedAt: null,
      messageCount: 0,
      replyMode: 'direct',
    });
  });

  it('answers 500 Internal when the reply does not match its response schema', async () => {
    repo.create.mockResolvedValue(fromPartial(aSession({ createdAt: 'not a date' })));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(500);
    expect(res.json()).toMatchObject({ success: false, error: 'Internal' });
  });

  it('rejects a missing title with 400 and never reaches the repository', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/sessions', payload: {} });

    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ success: false, error: 'Validation' });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it.each([
    ['an empty title', ''],
    ['a blank title', '   '],
    ['a title over the limit', 'x'.repeat(SESSION_TITLE_MAX_LENGTH + 1)],
  ])('rejects %s with 400', async (_case, title) => {
    const res = await app.inject({ method: 'POST', url: '/api/sessions', payload: { title } });

    expect(res.statusCode).toBe(400);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('surfaces a repository failure as a 500 in the standard error shape', async () => {
    repo.create.mockRejectedValue(new Error('database unavailable'));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(500);
    expect(res.json()).toMatchObject({ success: false });
  });

  it('maps a Postgres unique-violation onto 409 without leaking the driver message', async () => {
    repo.create.mockRejectedValue(Object.assign(new Error('duplicate key'), { code: '23505' }));

    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: { title: 'A session' },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json().message).not.toContain('duplicate key');
  });
});

describe('GET /api/sessions/:sessionId', () => {
  it('returns the session when it exists', async () => {
    repo.findById.mockResolvedValue(fromPartial(aSession()));

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: SESSION_ID });
    // Owner-scoped: the lookup is filtered to the auth session's user.
    expect(repo.findById).toHaveBeenCalledWith({ sessionId: SESSION_ID }, REGISTERED_USER_ID);
  });

  it('returns an archived Session by id, marked archived', async () => {
    repo.findById.mockResolvedValue(fromPartial(aSession({ archived: true })));

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: SESSION_ID, archived: true });
  });

  it('names the reply still streaming, so a page reloaded mid-reply can re-attach to it', async () => {
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    repo.findById.mockResolvedValue(fromPartial(aSession()));
    replyStreams.activeStreams.set(SESSION_ID, STREAM_ID);

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.json()).toMatchObject({ id: SESSION_ID, activeStreamId: STREAM_ID });
  });

  it('shows the Run waiting on its question, with the stream it was asked on', async () => {
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    const RUN = '44444444-4444-4444-8444-444444444444';
    repo.findById.mockResolvedValue(fromPartial(aSession()));
    replyStreams.activeStreams.set(SESSION_ID, STREAM_ID);
    replyStreams.ended.add(STREAM_ID);
    vi.mocked(runRepository.findWaiting).mockResolvedValueOnce([
      { id: RUN, sessionId: SESSION_ID, questionMessageId: '88888888-8888-4888-8888-888888888888' },
    ]);
    vi.mocked(runRepository.countCompletedSteps).mockResolvedValueOnce(5);

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.json()).toMatchObject({
      activeStreamId: null,
      waitingRun: { id: RUN, streamId: STREAM_ID, stepsCompleted: 5 },
    });
  });

  it('shows no waiting Run when none waits', async () => {
    repo.findById.mockResolvedValue(fromPartial(aSession()));

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.json()).toMatchObject({ waitingRun: null });
  });

  it('names no reply once the latest one has ended, or when none was ever sent', async () => {
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    repo.findById.mockResolvedValue(fromPartial(aSession()));

    const none = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });
    replyStreams.activeStreams.set(SESSION_ID, STREAM_ID);
    replyStreams.ended.add(STREAM_ID);
    const ended = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(none.json()).toMatchObject({ activeStreamId: null });
    expect(ended.json()).toMatchObject({ activeStreamId: null });
  });

  it('returns 404 with a NotFound code when the session is absent or not owned', async () => {
    repo.findById.mockResolvedValue(null);

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ success: false, error: 'NotFound' });
  });

  it('rejects a non-UUID id with 400 before touching the repository', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions/not-a-uuid' });

    expect(res.statusCode).toBe(400);
    expect(repo.findById).not.toHaveBeenCalled();
  });

  it('rejects an unauthenticated read with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'GET', url: `/api/sessions/${SESSION_ID}` });

    expect(res.statusCode).toBe(401);
    expect(repo.findById).not.toHaveBeenCalled();
  });
});

describe('GET /api/sessions', () => {
  const page = { sessions: [aSession()], nextCursor: null, hasMore: false };

  it('returns a page of sessions', async () => {
    repo.findAll.mockResolvedValue(fromPartial(page));

    const res = await app.inject({ method: 'GET', url: '/api/sessions' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ hasMore: false, nextCursor: null });
  });

  it('applies the default limit when none is supplied', async () => {
    repo.findAll.mockResolvedValue(fromPartial(page));

    await app.inject({ method: 'GET', url: '/api/sessions' });

    // Owner-scoped: the auth session's user is the first argument.
    expect(repo.findAll).toHaveBeenCalledWith(REGISTERED_USER_ID, 10, undefined, false);
  });

  it('coerces the limit query parameter to a number', async () => {
    repo.findAll.mockResolvedValue(fromPartial(page));

    await app.inject({ method: 'GET', url: '/api/sessions?limit=25' });

    expect(repo.findAll).toHaveBeenCalledWith(REGISTERED_USER_ID, 25, undefined, false);
  });

  it('passes the pagination cursor through', async () => {
    repo.findAll.mockResolvedValue(fromPartial(page));

    await app.inject({ method: 'GET', url: `/api/sessions?cursor=${SESSION_ID}` });

    expect(repo.findAll).toHaveBeenCalledWith(REGISTERED_USER_ID, 10, SESSION_ID, false);
  });

  it('lists only archived Sessions when asked with ?archived=true', async () => {
    repo.findAll.mockResolvedValue(fromPartial(page));

    await app.inject({ method: 'GET', url: '/api/sessions?archived=true' });

    expect(repo.findAll).toHaveBeenCalledWith(REGISTERED_USER_ID, 10, undefined, true);
  });

  it('rejects a non-boolean archived flag', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions?archived=maybe' });

    expect(res.statusCode).toBe(400);
    expect(repo.findAll).not.toHaveBeenCalled();
  });

  it('rejects an unauthenticated list with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'GET', url: '/api/sessions' });

    expect(res.statusCode).toBe(401);
    expect(repo.findAll).not.toHaveBeenCalled();
  });

  it('rejects a limit above the configured maximum', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions?limit=101' });

    expect(res.statusCode).toBe(400);
    expect(repo.findAll).not.toHaveBeenCalled();
  });

  it('rejects a limit below 1', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions?limit=0' });

    expect(res.statusCode).toBe(400);
  });

  it('rejects a malformed cursor', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions?cursor=nope' });

    expect(res.statusCode).toBe(400);
  });
});

describe('GET /api/sessions/search', () => {
  it('returns matching sessions', async () => {
    repo.search.mockResolvedValue(fromPartial([aSession()]));

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=hello' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveLength(1);
    // Owner-scoped: the auth session's user is the first argument.
    expect(repo.search).toHaveBeenCalledWith(REGISTERED_USER_ID, 'hello', false);
  });

  it('returns a title-only match without a snippet', async () => {
    repo.search.mockResolvedValue(
      fromPartial([aSession({ title: 'Hello world', matchedContent: null })]),
    );

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=hello' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([
      {
        id: SESSION_ID,
        title: 'Hello world',
        createdAt: '2026-01-01T00:00:00.000Z',
        archived: false,
        archivedAt: null,
        messageCount: 0,
        replyMode: 'direct',
      },
    ]);
  });

  it('returns a content-only match with a snippet around the match', async () => {
    const content = `${'a'.repeat(60)} a Run job per message ${'b'.repeat(60)}`;
    repo.search.mockResolvedValue(
      fromPartial([
        aSession({ title: 'Should we move replies to Streams?', matchedContent: content }),
      ]),
    );

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=RUN%20JOB' });

    expect(res.statusCode).toBe(200);
    // 40 characters either side of the (case-insensitive) match, ellipsised where cut.
    expect(res.json<{ snippet: string }[]>()[0]?.snippet).toBe(
      `…${'a'.repeat(37)} a Run job per message ${'b'.repeat(27)}…`,
    );
  });

  it('leaves out the ellipsis on a side the Message does not continue past', async () => {
    repo.search.mockResolvedValue(
      fromPartial([aSession({ matchedContent: 'a Run job\nper  message' })]),
    );

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=job' });

    expect(res.json<{ snippet: string }[]>()[0]?.snippet).toBe('a Run job per message');
  });

  it('trims the query before searching', async () => {
    repo.search.mockResolvedValue(fromPartial([]));

    await app.inject({ method: 'GET', url: '/api/sessions/search?q=%20hello%20' });

    expect(repo.search).toHaveBeenCalledWith(REGISTERED_USER_ID, 'hello', false);
  });

  it.each(['%20%20', 'a'.repeat(101)])('rejects the query %j with 400', async (q) => {
    const res = await app.inject({ method: 'GET', url: `/api/sessions/search?q=${q}` });

    expect(res.statusCode).toBe(400);
    expect(repo.search).not.toHaveBeenCalled();
  });

  it('returns an empty list when nothing matches', async () => {
    repo.search.mockResolvedValue(fromPartial([]));

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=nothing' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });

  it("searches only the caller's Sessions, so another user's Session is never returned", async () => {
    repo.search.mockResolvedValue(fromPartial([]));

    await app.inject({ method: 'GET', url: '/api/sessions/search?q=hello' });

    // Owner scoping is the repository's first argument, taken from the auth session and never from the request.
    expect(repo.search).toHaveBeenCalledWith(REGISTERED_USER_ID, 'hello', false);
    expect(repo.search).not.toHaveBeenCalledWith(
      'another-user-id',
      expect.anything(),
      expect.anything(),
    );
  });

  it('searches archived Sessions only when asked with archived=true', async () => {
    repo.search.mockResolvedValue(fromPartial([aSession({ archived: true })]));

    const res = await app.inject({
      method: 'GET',
      url: '/api/sessions/search?q=hello&archived=true',
    });

    expect(res.statusCode).toBe(200);
    expect(repo.search).toHaveBeenCalledWith(REGISTERED_USER_ID, 'hello', true);
  });

  it('rejects a missing query string with 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions/search' });

    expect(res.statusCode).toBe(400);
    expect(repo.search).not.toHaveBeenCalled();
  });

  it('rejects an unauthenticated search with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=hello' });

    expect(res.statusCode).toBe(401);
    expect(repo.search).not.toHaveBeenCalled();
  });

  it('rejects an empty query string with 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/sessions/search?q=' });

    expect(res.statusCode).toBe(400);
  });

  it('is matched ahead of the /:sessionId route', async () => {
    repo.search.mockResolvedValue(fromPartial([]));

    await app.inject({ method: 'GET', url: '/api/sessions/search?q=x' });

    // A route-ordering regression would send this to findById instead.
    expect(repo.search).toHaveBeenCalled();
    expect(repo.findById).not.toHaveBeenCalled();
  });
});

describe.each([
  ['archive', 'archived', true],
  ['restore', 'restored', false],
] as const)('POST /api/sessions/:sessionId/%s', (action, _past, archived) => {
  const url = `/api/sessions/${SESSION_ID}/${action}`;
  const method = repo[action];

  it(`${action}s the caller's own Session and returns it`, async () => {
    method.mockResolvedValue(fromPartial(aSession({ archived })));

    const res = await app.inject({ method: 'POST', url });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: SESSION_ID, archived });
    // Owner-scoped: the auth session's user is part of the lookup.
    expect(method).toHaveBeenCalledWith(SESSION_ID, REGISTERED_USER_ID);
  });

  if (action === 'archive') {
    it('cancels the Run waiting in the Session so it cannot write into it', async () => {
      const RUN = '44444444-4444-4444-8444-444444444444';
      const QUESTION = '88888888-8888-4888-8888-888888888888';
      method.mockResolvedValue(fromPartial(aSession({ archived })));
      vi.mocked(runRepository.findWaiting).mockResolvedValueOnce([
        { id: RUN, sessionId: SESSION_ID, questionMessageId: QUESTION },
      ]);

      await app.inject({ method: 'POST', url });

      expect(runRepository.findWaiting).toHaveBeenCalledWith({
        sessionId: SESSION_ID,
        userId: REGISTERED_USER_ID,
      });
      expect(replyStreams.runCancelRequests.has(RUN)).toBe(true);
      expect(promoteClarifyingQuestionTimeout).toHaveBeenCalledWith(QUESTION, expect.anything());
    });
  }

  it('is idempotent: repeating it answers 200 again', async () => {
    method.mockResolvedValue(fromPartial(aSession({ archived })));

    const first = await app.inject({ method: 'POST', url });
    const second = await app.inject({ method: 'POST', url });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
  });

  it("answers a typed 404 for a Session the caller doesn't own or that doesn't exist", async () => {
    method.mockResolvedValue(null);

    const res = await app.inject({ method: 'POST', url });

    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ success: false, error: 'NotFound' });
  });

  it('rejects a non-UUID id with 400 before touching the repository', async () => {
    const res = await app.inject({ method: 'POST', url: `/api/sessions/not-a-uuid/${action}` });

    expect(res.statusCode).toBe(400);
    expect(method).not.toHaveBeenCalled();
  });

  it('rejects an unauthenticated call with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'POST', url });

    expect(res.statusCode).toBe(401);
    expect(method).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/sessions/:sessionId', () => {
  const url = `/api/sessions/${SESSION_ID}`;

  it("renames the caller's own Session with the trimmed title and returns it", async () => {
    repo.rename.mockResolvedValue(fromPartial(aSession({ title: 'Better title' })));

    const res = await app.inject({ method: 'PATCH', url, payload: { title: '  Better title  ' } });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: SESSION_ID, title: 'Better title' });
    expect(repo.rename).toHaveBeenCalledWith(SESSION_ID, REGISTERED_USER_ID, 'Better title');
  });

  it.each([
    ['empty', ''],
    ['whitespace-only', '   '],
    ['over the length cap', 'x'.repeat(201)],
  ])('rejects a %s title with 400 before touching the repository', async (_name, title) => {
    const res = await app.inject({ method: 'PATCH', url, payload: { title } });

    expect(res.statusCode).toBe(400);
    expect(repo.rename).not.toHaveBeenCalled();
  });

  it("answers a typed 404 for a Session the caller doesn't own or that doesn't exist", async () => {
    repo.rename.mockResolvedValue(null);

    const res = await app.inject({ method: 'PATCH', url, payload: { title: 'Nope' } });

    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ success: false, error: 'NotFound' });
  });

  it('rejects an unauthenticated call with 401 and never reaches the repository', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await app.inject({ method: 'PATCH', url, payload: { title: 'Nope' } });

    expect(res.statusCode).toBe(401);
    expect(repo.rename).not.toHaveBeenCalled();
  });
});
