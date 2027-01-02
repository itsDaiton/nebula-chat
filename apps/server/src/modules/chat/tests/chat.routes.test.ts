import type { FastifyInstance, LightMyRequestResponse } from 'fastify';
import { fromPartial } from '@total-typescript/shoehorn';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODEL_CATALOG } from '@nebula-chat/contracts';
import type { DirectReplyJob, RunJob } from '@nebula-chat/contracts';
import { liveChannel, parseLiveMessage } from '@nebula-chat/redis';
import { env } from '@server/env';
import { createTestApp } from '@server/test/app';
import { replyStreams } from '@server/test/memoryReplyStreams';
import {
  guestSession,
  registeredSession,
  REGISTERED_USER_ID,
  unverifiedSession,
} from '@server/test/session';

const fakeTx = { __tx: true };

// The send path's one transaction runs against the faked repositories below.
vi.mock('@server/db', () => ({
  db: { transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(fakeTx)) },
  closeDb: vi.fn(async () => undefined),
}));

vi.mock('@server/auth', () => ({
  auth: { api: { getSession: vi.fn() }, handler: vi.fn() },
}));

// The repositories are the boundary to Postgres; everything above them is real.
vi.mock('@server/modules/session/session.repository', () => ({
  sessionRepository: { findOwned: vi.fn(), updateModelTx: vi.fn(), updateParametersTx: vi.fn() },
}));

vi.mock('@server/modules/message/message.repository', () => ({
  messageRepository: {
    createTx: vi.fn(),
    countPromptsByOwner: vi.fn(),
    findLatestPromptTx: vi.fn(),
    countRegenerationTx: vi.fn(),
    deleteRepliesSinceTx: vi.fn(),
  },
}));

vi.mock('@server/modules/run/run.repository', () => ({
  runRepository: { createTx: vi.fn(), claimWaitingTx: vi.fn(), findWaiting: vi.fn() },
}));

vi.mock('@server/modules/modelCall/modelCall.repository', () => ({
  modelCallRepository: { sumCostUsd: vi.fn() },
}));

vi.mock('@server/modules/ownKey/ownKey.repository', () => ({
  ownKeyRepository: { findValid: vi.fn() },
}));

vi.mock('@server/modules/user/user.repository', () => ({
  userRepository: { findLastActiveAt: vi.fn(), setLastActiveAt: vi.fn() },
}));

// @server/redis is the boundary to Redis: stream owners live in memory.
vi.mock('@server/redis', () => ({
  redis: {
    connection: {},
    pubsub: { publish: vi.fn(async () => 1) },
    close: vi.fn(async () => undefined),
  },
  closeRedis: vi.fn(async () => undefined),
}));

vi.mock('@server/modules/stream/stream.repository', async () => {
  const { streamRepositoryFake } = await import('@server/test/memoryReplyStreams.js');
  return { streamRepository: streamRepositoryFake };
});

// The queue producers are the boundary to BullMQ: enqueued jobs are kept in memory.
const { enqueued, enqueuedRuns } = vi.hoisted(() => ({
  enqueued: [] as DirectReplyJob[],
  enqueuedRuns: [] as RunJob[],
}));
vi.mock('@server/queue/directReply', () => ({
  enqueueDirectReply: vi.fn(async (job: DirectReplyJob) => {
    enqueued.push(job);
  }),
}));
vi.mock('@server/queue/run', () => ({
  enqueueRun: vi.fn(async (job: RunJob) => {
    enqueuedRuns.push(job);
  }),
}));
vi.mock('@server/queue/clarifyingQuestionTimeout', () => ({
  removeClarifyingQuestionTimeout: vi.fn(async () => undefined),
}));
vi.mock('@server/queue/queues', () => ({ closeQueue: vi.fn(async () => undefined) }));

import { removeClarifyingQuestionTimeout } from '@server/queue/clarifyingQuestionTimeout';
import { enqueueDirectReply } from '@server/queue/directReply';
import { enqueueRun } from '@server/queue/run';
import { redis } from '@server/redis';
import { auth } from '@server/auth';
import { messageRepository } from '@server/modules/message/message.repository';
import { modelCallRepository } from '@server/modules/modelCall/modelCall.repository';
import { runRepository } from '@server/modules/run/run.repository';
import { sessionRepository } from '@server/modules/session/session.repository';
import { ownKeyRepository } from '@server/modules/ownKey/ownKey.repository';
import { userRepository } from '@server/modules/user/user.repository';

const mockedGetSession = vi.mocked(auth.api.getSession);
const sessionRepo = vi.mocked(sessionRepository);
const messageRepo = vi.mocked(messageRepository);
const runRepo = vi.mocked(runRepository);
const modelCallRepo = vi.mocked(modelCallRepository);
const userRepo = vi.mocked(userRepository);
const ownKeyRepo = vi.mocked(ownKeyRepository);

const OPENAI_KEY_ID = '44444444-4444-4444-8444-444444444444';
const ANTHROPIC_KEY_ID = '55555555-5555-4555-8555-555555555555';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const MESSAGE_ID = '22222222-2222-4222-8222-222222222222';
const RUN_ID = '33333333-3333-4333-8333-333333333333';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const validBody = { content: 'what is 2+2?' };

// The send route is rate-limited to 10 requests per minute per IP, and
// @fastify/rate-limit keeps that state for the life of the app, so each request
// comes from its own address; the limit itself is exercised deliberately below.
let nextIp = 0;
const uniqueIp = () => `10.1.${Math.floor(nextIp / 256) % 256}.${nextIp++ % 256}`;

const send = async (
  payload: object,
  { sessionId = SESSION_ID, remoteAddress = uniqueIp() } = {},
): Promise<LightMyRequestResponse> =>
  app.inject({
    method: 'POST',
    url: `/api/sessions/${sessionId}/messages`,
    payload,
    remoteAddress,
  });

let app: FastifyInstance;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(async () => {
  await app.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  replyStreams.reset();
  enqueued.length = 0;
  enqueuedRuns.length = 0;
  // Default: an authenticated Registered user (uncapped) sending to a Session they own.
  mockedGetSession.mockResolvedValue(registeredSession() as never);
  messageRepo.countPromptsByOwner.mockResolvedValue(0);
  sessionRepo.findOwned.mockResolvedValue(
    fromPartial({
      id: SESSION_ID,
      userId: REGISTERED_USER_ID,
      model: 'gpt-6-luna',
      parameters: {},
      replyMode: 'direct',
    }),
  );
  messageRepo.createTx.mockResolvedValue(fromPartial({ id: MESSAGE_ID }));
  messageRepo.findLatestPromptTx.mockResolvedValue(null);
  runRepo.createTx.mockResolvedValue({ id: RUN_ID });
  runRepo.claimWaitingTx.mockResolvedValue(null);
  runRepo.findWaiting.mockResolvedValue([]);
  modelCallRepo.sumCostUsd.mockResolvedValue(0);
  ownKeyRepo.findValid.mockResolvedValue([]);
  userRepo.findLastActiveAt.mockResolvedValue(null);
});

describe('POST /api/sessions/:sessionId/messages', () => {
  it('answers 202 with the persisted Message and the stream to read its reply from', async () => {
    const res = await send(validBody);

    expect(res.statusCode).toBe(202);
    const body = res.json<{ messageId: string; streamId: string }>();
    expect(body).toEqual({ messageId: MESSAGE_ID, streamId: expect.stringMatching(UUID) });
  });

  it('persists the user Message in the Session before answering', async () => {
    await send(validBody);

    expect(messageRepo.createTx).toHaveBeenCalledExactlyOnceWith(fakeTx, {
      sessionId: SESSION_ID,
      role: 'user',
      content: 'what is 2+2?',
    });
  });

  it('records the User as active when they have never been', async () => {
    await send(validBody);

    expect(userRepo.setLastActiveAt).toHaveBeenCalledExactlyOnceWith(
      REGISTERED_USER_ID,
      expect.any(Date),
    );
  });

  it('enqueues one Direct reply job carrying IDs and the Parameters to reply with, never the content', async () => {
    const res = await send(validBody);

    expect(enqueued).toEqual([
      {
        userId: REGISTERED_USER_ID,
        sessionId: SESSION_ID,
        messageId: MESSAGE_ID,
        streamId: res.json<{ streamId: string }>().streamId,
        parameters: { effort: 'medium', maxOutput: 128_000 },
      },
    ]);
  });

  it('makes the caller the only User who may read the reply stream', async () => {
    const res = await send(validBody);

    const { streamId } = res.json<{ streamId: string }>();
    expect(replyStreams.owners.get(streamId)).toBe(REGISTERED_USER_ID);
  });

  it('records the reply as the Session’s in-flight stream, so a refreshed page can re-attach to it', async () => {
    const res = await send(validBody);

    const { streamId } = res.json<{ streamId: string }>();
    expect(replyStreams.activeStreams.get(SESSION_ID)).toBe(streamId);
  });

  it("binds the Session to the Model the caller picked when it differs from the Session's", async () => {
    await send({ ...validBody, model: 'gpt-6.1-terra' });

    expect(sessionRepo.updateModelTx).toHaveBeenCalledExactlyOnceWith(
      fakeTx,
      SESSION_ID,
      'gpt-6.1-terra',
    );
  });

  it('accepts a Model in the catalog as the Session’s Model', async () => {
    const res = await send({ ...validBody, model: 'claude-haiku-5-5' });

    expect(res.statusCode).toBe(202);
  });

  it("leaves the Session's Model alone when the caller picks the same one or none", async () => {
    await send({ ...validBody, model: 'gpt-6-luna' });
    await send(validBody);

    expect(sessionRepo.updateModelTx).not.toHaveBeenCalled();
  });

  describe('with Parameters', () => {
    const onSession = (
      session: Partial<NonNullable<Awaited<ReturnType<typeof sessionRepository.findOwned>>>>,
    ) =>
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({
          id: SESSION_ID,
          userId: REGISTERED_USER_ID,
          model: 'gpt-6-luna',
          parameters: {},
          replyMode: 'direct',
          ...session,
        }),
      );

    it('keeps the effort asked for on the Session and replies with it', async () => {
      const res = await send({ ...validBody, parameters: { effort: 'high' } });

      expect(res.statusCode).toBe(202);
      expect(sessionRepo.updateParametersTx).toHaveBeenCalledExactlyOnceWith(fakeTx, SESSION_ID, {
        effort: 'high',
      });
      expect(enqueued[0]?.parameters).toEqual({ effort: 'high', maxOutput: 128_000 });
    });

    it('goes back to the defaults on a send without them', async () => {
      onSession({ parameters: { effort: 'high' } });

      await send(validBody);

      expect(sessionRepo.updateParametersTx).toHaveBeenCalledExactlyOnceWith(
        fakeTx,
        SESSION_ID,
        {},
      );
      expect(enqueued[0]?.parameters).toEqual({ effort: 'medium', maxOutput: 128_000 });
    });

    it('leaves the Session alone when they are the ones it holds', async () => {
      onSession({ parameters: { effort: 'high' } });

      await send({ ...validBody, parameters: { effort: 'high' } });

      expect(sessionRepo.updateParametersTx).not.toHaveBeenCalled();
    });

    it.each([
      ['an effort the Model does not list', 'gpt-6-luna', 'minimal'],
      ['any effort on a Model that takes none', 'claude-haiku-4-5', 'low'],
    ])(
      'answers 400 InvalidParameter to %s, storing and enqueuing nothing',
      async (_what, model, effort) => {
        const res = await send({ ...validBody, model, parameters: { effort } });

        expect(res.statusCode).toBe(400);
        expect(res.json()).toMatchObject({ success: false, error: 'InvalidParameter' });
        expect(sessionRepo.updateModelTx).not.toHaveBeenCalled();
        expect(sessionRepo.updateParametersTx).not.toHaveBeenCalled();
        expect(messageRepo.createTx).not.toHaveBeenCalled();
        expect(enqueued).toEqual([]);
      },
    );

    it('answers 400 InvalidParameter to a Metered user above medium effort, saying why', async () => {
      mockedGetSession.mockResolvedValue(unverifiedSession() as never);

      const res = await send({ ...validBody, parameters: { effort: 'high' } });

      expect(res.statusCode).toBe(400);
      expect(res.json()).toEqual({
        success: false,
        error: 'InvalidParameter',
        message: 'The effort asked for is above what an account without a verified email can use.',
      });
      expect(messageRepo.createTx).not.toHaveBeenCalled();
    });

    it('replies to a Metered user at medium when the Model’s default is above it', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);

      await send({ ...validBody, model: 'claude-sonnet-5-5' });

      expect(enqueued[0]?.parameters?.effort).toBe('medium');
    });

    it('ignores them in a Run Session, whose Agents have their own', async () => {
      onSession({ replyMode: 'run' });

      const res = await send({ ...validBody, parameters: { effort: 'minimal' } });

      expect(res.statusCode).toBe(202);
      expect(sessionRepo.updateParametersTx).not.toHaveBeenCalled();
      expect(enqueuedRuns[0]).not.toHaveProperty('parameters');
    });
  });

  describe('on a Retired model', () => {
    const onSessionModel = (model: string, replyMode: 'direct' | 'run' = 'direct') =>
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({ id: SESSION_ID, userId: REGISTERED_USER_ID, model, replyMode }),
      );

    it("answers 410 ModelRetired to a send naming one, leaving the Session's Model, persisting and enqueuing nothing", async () => {
      const res = await send({ ...validBody, model: 'gpt-5' });

      expect(res.statusCode).toBe(410);
      expect(res.json()).toMatchObject({ success: false, error: 'ModelRetired' });
      expect(sessionRepo.updateModelTx).not.toHaveBeenCalled();
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toEqual([]);
    });

    it('answers 410 to a Direct send that would reply on the Session’s Retired model', async () => {
      onSessionModel('gpt-5');

      const res = await send(validBody);

      expect(res.statusCode).toBe(410);
      expect(enqueued).toEqual([]);
    });

    it('accepts a send that moves the Session off its Retired model', async () => {
      onSessionModel('gpt-5');

      const res = await send({ ...validBody, model: 'gpt-6.1-terra' });

      expect(res.statusCode).toBe(202);
      expect(sessionRepo.updateModelTx).toHaveBeenCalledExactlyOnceWith(
        fakeTx,
        SESSION_ID,
        'gpt-6.1-terra',
      );
    });

    it('accepts a Run send on a Session left on one, since a Run never calls it', async () => {
      onSessionModel('gpt-5', 'run');

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
    });
  });

  describe('on a Premium model', () => {
    const PREMIUM = 'claude-fable-5-2';
    const onSessionModel = (model: string, replyMode: 'direct' | 'run' = 'direct') =>
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({ id: SESSION_ID, userId: REGISTERED_USER_ID, model, replyMode }),
      );

    it.each([
      ['a Guest', guestSession],
      ['an unverified Registered user', unverifiedSession],
    ])(
      "answers 403 ModelNotAllowed to %s, leaving the Session's Model, persisting and enqueuing nothing",
      async (_who, session) => {
        mockedGetSession.mockResolvedValue(session() as never);

        const res = await send({ ...validBody, model: PREMIUM });

        expect(res.statusCode).toBe(403);
        expect(res.json()).toMatchObject({ success: false, error: 'ModelNotAllowed' });
        expect(sessionRepo.updateModelTx).not.toHaveBeenCalled();
        expect(messageRepo.createTx).not.toHaveBeenCalled();
        expect(enqueued).toEqual([]);
      },
    );

    it('answers 403 to a Metered Direct send that would reply on the Session’s Premium model', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      onSessionModel(PREMIUM);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(enqueued).toEqual([]);
    });

    it('lets a verified Registered user send on one', async () => {
      const res = await send({ ...validBody, model: PREMIUM });

      expect(res.statusCode).toBe(202);
      expect(sessionRepo.updateModelTx).toHaveBeenCalledExactlyOnceWith(
        fakeTx,
        SESSION_ID,
        PREMIUM,
      );
    });

    it('leaves a Metered Run send alone, since a Run never calls the Session’s Model', async () => {
      mockedGetSession.mockResolvedValue(unverifiedSession() as never);
      onSessionModel(PREMIUM, 'run');

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
    });

    it('leaves a Metered Run send naming one alone', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      onSessionModel('gpt-6-luna', 'run');

      const res = await send({ ...validBody, model: PREMIUM });

      expect(res.statusCode).toBe(202);
    });
  });

  it("answers 404 for a Session the caller doesn't own, persisting and enqueuing nothing", async () => {
    sessionRepo.findOwned.mockResolvedValue(null);

    const res = await send(validBody);

    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ success: false, error: 'NotFound' });
    expect(messageRepo.createTx).not.toHaveBeenCalled();
    expect(enqueued).toEqual([]);
  });

  it('refuses a Message to an archived Session with a Conflict telling the client to restore it', async () => {
    sessionRepo.findOwned.mockResolvedValue(
      fromPartial({
        id: SESSION_ID,
        userId: REGISTERED_USER_ID,
        model: 'gpt-6-luna',
        archivedAt: new Date(),
      }),
    );

    const res = await send(validBody);

    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ success: false, error: 'Conflict' });
    expect(res.json().message).toMatch(/restore/i);
    expect(messageRepo.createTx).not.toHaveBeenCalled();
    expect(enqueued).toEqual([]);
  });

  describe('to a Mock Session', () => {
    const MOCK_SESSION = fromPartial<
      NonNullable<Awaited<ReturnType<typeof sessionRepository.findOwned>>>
    >({
      id: SESSION_ID,
      userId: REGISTERED_USER_ID,
      model: 'gpt-6-luna',
      parameters: {},
      replyMode: 'direct',
      mock: true,
    });
    afterEach(() => {
      env.MOCK_MODE = 'off';
    });

    it('is refused with a clear Conflict, and stores nothing, once mock is off', async () => {
      sessionRepo.findOwned.mockResolvedValue(MOCK_SESSION);

      const res = await send(validBody);

      expect(res.statusCode).toBe(409);
      expect(res.json()).toMatchObject({
        error: 'Conflict',
        message: 'This is a Mock Session, and Mock Sessions are turned off.',
      });
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toEqual([]);
    });

    it.each([
      ['admin', MOCK_SESSION],
      ['only', { ...MOCK_SESSION, mock: false }],
    ] as const)('is queued without an Own key with MOCK_MODE %s', async (mode, session) => {
      env.MOCK_MODE = mode;
      sessionRepo.findOwned.mockResolvedValue(session);
      ownKeyRepo.findValid.mockResolvedValue([{ id: OPENAI_KEY_ID, provider: 'openai' }]);

      expect((await send(validBody)).statusCode).toBe(202);
      expect(ownKeyRepo.findValid).not.toHaveBeenCalled();
      expect(enqueued).toHaveLength(1);
      expect(enqueued[0]).not.toHaveProperty('keyRefs');
    });

    it('costs nothing, so a spent allowance never refuses it', async () => {
      env.MOCK_MODE = 'admin';
      sessionRepo.findOwned.mockResolvedValue(MOCK_SESSION);
      modelCallRepo.sumCostUsd.mockResolvedValue(env.SPEND_ALLOWANCE_USD);

      expect((await send(validBody)).statusCode).toBe(202);
      expect(ownKeyRepo.findValid).not.toHaveBeenCalled();
    });
  });

  it('answers 413 for a Message over the prompt token budget, before persisting it', async () => {
    const res = await send({ ...validBody, content: 'token '.repeat(2_500) });

    expect(res.statusCode).toBe(413);
    expect(res.json()).toMatchObject({ error: 'PayloadTooLarge' });
    expect(messageRepo.createTx).not.toHaveBeenCalled();
  });

  it('accepts a Message that quotes a special token of the tokenizer', async () => {
    const content = `What does <|endoftext|> mean? ${'token '.repeat(400)}`;

    const res = await send({ ...validBody, content });

    expect(res.statusCode).toBe(202);
    expect(messageRepo.createTx).toHaveBeenCalledWith(fakeTx, expect.objectContaining({ content }));
  });

  it('answers 500 when the job cannot be enqueued', async () => {
    vi.mocked(enqueueDirectReply).mockRejectedValueOnce(new Error('redis down'));

    const res = await send(validBody);

    expect(res.statusCode).toBe(500);
    expect(res.json()).toMatchObject({ error: 'Internal' });
  });

  describe('validation', () => {
    it.each([
      ['empty content', { ...validBody, content: '' }],
      ['an unknown Model', { ...validBody, model: 'gpt-0' }],
    ])('rejects %s with a 400 before any work happens', async (_case, payload) => {
      const res = await send(payload);

      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ success: false, error: 'Validation' });
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toEqual([]);
    });

    it('rejects a session id that is not a UUID', async () => {
      const res = await send(validBody, { sessionId: 'not-a-uuid' });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('Run mode', () => {
    const runBody = validBody;

    beforeEach(() => {
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({
          id: SESSION_ID,
          userId: REGISTERED_USER_ID,
          model: 'gpt-6-luna',
          replyMode: 'run',
        }),
      );
    });

    it('answers 202 with the persisted Message, its stream and the Run it started', async () => {
      const res = await send(runBody);

      expect(res.statusCode).toBe(202);
      expect(res.json()).toEqual({
        messageId: MESSAGE_ID,
        streamId: expect.stringMatching(UUID),
        runId: RUN_ID,
      });
    });

    it('creates the Run, queued, for the Message in the same transaction', async () => {
      await send(runBody);

      expect(runRepo.createTx).toHaveBeenCalledExactlyOnceWith(fakeTx, {
        userId: REGISTERED_USER_ID,
        sessionId: SESSION_ID,
        messageId: MESSAGE_ID,
      });
    });

    it('enqueues one Run job carrying only IDs, and no Direct reply', async () => {
      const res = await send(runBody);

      expect(enqueuedRuns).toEqual([
        {
          userId: REGISTERED_USER_ID,
          sessionId: SESSION_ID,
          messageId: MESSAGE_ID,
          streamId: res.json<{ streamId: string }>().streamId,
          runId: RUN_ID,
        },
      ]);
      expect(enqueued).toEqual([]);
    });

    it('lets the caller read the Run’s stream and re-attach to it', async () => {
      const res = await send(runBody);

      const { streamId } = res.json<{ streamId: string }>();
      expect(replyStreams.owners.get(streamId)).toBe(REGISTERED_USER_ID);
      expect(replyStreams.activeStreams.get(SESSION_ID)).toBe(streamId);
    });

    it('leaves a Direct reply Session without a Run, even when the body asks for one', async () => {
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({
          id: SESSION_ID,
          userId: REGISTERED_USER_ID,
          model: 'gpt-6-luna',
          replyMode: 'direct',
        }),
      );
      const res = await send(runBody);

      expect(res.json()).not.toHaveProperty('runId');
      expect(runRepo.createTx).not.toHaveBeenCalled();
      expect(enqueuedRuns).toEqual([]);
    });
  });

  describe('regenerating a reply', () => {
    const PROMPT = {
      id: '66666666-6666-4666-8666-666666666666',
      content: validBody.content,
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    };
    const regenerate = (id = PROMPT.id) => send({ ...validBody, regenerateMessageId: id });

    beforeEach(() => {
      messageRepo.findLatestPromptTx.mockResolvedValue(PROMPT);
    });

    it('answers the stored prompt again past the cache, deleting its old reply and storing no Message', async () => {
      const res = await regenerate();

      expect(res.json()).toMatchObject({ messageId: PROMPT.id });
      expect(messageRepo.deleteRepliesSinceTx).toHaveBeenCalledExactlyOnceWith(
        fakeTx,
        SESSION_ID,
        PROMPT.createdAt,
      );
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toMatchObject([{ messageId: PROMPT.id, regenerate: true }]);
    });

    it('counts it against the Message allowance on the prompt it answers', async () => {
      await regenerate();

      expect(messageRepo.countRegenerationTx).toHaveBeenCalledExactlyOnceWith(fakeTx, PROMPT.id);
    });

    it('keeps an earlier reply to the same text when the prompt to answer never arrived', async () => {
      const res = await regenerate('77777777-7777-4777-8777-777777777777');

      expect(res.json()).toMatchObject({ messageId: MESSAGE_ID });
      expect(messageRepo.deleteRepliesSinceTx).not.toHaveBeenCalled();
      expect(messageRepo.countRegenerationTx).not.toHaveBeenCalled();
      expect(messageRepo.createTx).toHaveBeenCalledOnce();
    });

    it('starts a new Run for the stored prompt in a Run Session', async () => {
      sessionRepo.findOwned.mockResolvedValue(
        fromPartial({ id: SESSION_ID, model: 'gpt-6-luna', replyMode: 'run' }),
      );

      await regenerate();

      expect(runRepo.createTx).toHaveBeenCalledWith(
        fakeTx,
        expect.objectContaining({ messageId: PROMPT.id }),
      );
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueuedRuns).toMatchObject([{ messageId: PROMPT.id, runId: RUN_ID }]);
    });

    it('stores any other text as a new Message, so it cannot slip past the Message allowance', async () => {
      const res = await send({ content: 'something new', regenerateMessageId: PROMPT.id });

      expect(res.json()).toMatchObject({ messageId: MESSAGE_ID });
      expect(messageRepo.createTx).toHaveBeenCalledOnce();
      expect(messageRepo.deleteRepliesSinceTx).not.toHaveBeenCalled();
    });

    it('stores the Message when the first send never arrived', async () => {
      messageRepo.findLatestPromptTx.mockResolvedValue(null);

      await regenerate();

      expect(messageRepo.createTx).toHaveBeenCalledOnce();
    });

    it('refuses a Guest at the cap, keeping the old reply', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      messageRepo.countPromptsByOwner.mockResolvedValue(env.GUEST_MESSAGE_ALLOWANCE);

      const res = await regenerate();

      expect(res.statusCode).toBe(403);
      expect(messageRepo.deleteRepliesSinceTx).not.toHaveBeenCalled();
    });

    it('still answers a waiting Run, deleting nothing', async () => {
      runRepo.claimWaitingTx.mockResolvedValue({
        id: RUN_ID,
        messageId: MESSAGE_ID,
        questionMessageId: null,
      });

      await regenerate();

      expect(messageRepo.createTx).toHaveBeenCalledOnce();
      expect(messageRepo.deleteRepliesSinceTx).not.toHaveBeenCalled();
    });
  });

  it('stores the same text again on an ordinary send', async () => {
    messageRepo.findLatestPromptTx.mockResolvedValue(
      fromPartial({ id: MESSAGE_ID, content: validBody.content }),
    );

    await send(validBody);

    expect(messageRepo.createTx).toHaveBeenCalledOnce();
    expect(messageRepo.deleteRepliesSinceTx).not.toHaveBeenCalled();
  });

  describe('Spend allowance', () => {
    const BUDGET = env.SPEND_ALLOWANCE_USD;

    it('refuses a verified user at the budget with the typed 403 and the reset date, persisting nothing', async () => {
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ success: false, error: 'SpendAllowanceReached' });
      expect(res.json().message).toMatch(/resets on \d{4}-\d{2}-01T00:00:00\.000Z/);
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toEqual([]);
    });

    it('lets a verified user under the budget send', async () => {
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET - 0.01);

      expect((await send(validBody)).statusCode).toBe(202);
    });

    it('refuses a Run request the same way, as a regeneration resends through this route', async () => {
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ error: 'SpendAllowanceReached' });
      expect(enqueuedRuns).toEqual([]);
    });

    it('never refuses a Message that answers a waiting Run', async () => {
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET + 5);
      runRepo.findWaiting.mockResolvedValue([
        { id: RUN_ID, sessionId: SESSION_ID, questionMessageId: null },
      ]);
      runRepo.claimWaitingTx.mockResolvedValue({
        id: RUN_ID,
        messageId: MESSAGE_ID,
        questionMessageId: null,
      });
      messageRepo.createTx.mockResolvedValue(fromPartial({ id: MESSAGE_ID }));

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
      expect(enqueuedRuns).toHaveLength(1);
    });

    it('leaves a Metered user alone, never summing their calls', async () => {
      mockedGetSession.mockResolvedValue(unverifiedSession() as never);
      messageRepo.countPromptsByOwner.mockResolvedValue(0);
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET + 5);

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
      expect(modelCallRepo.sumCostUsd).not.toHaveBeenCalled();
    });
  });

  describe('Own keys', () => {
    const BUDGET = env.SPEND_ALLOWANCE_USD;
    const session = (model: string, replyMode: 'direct' | 'run') =>
      fromPartial<Awaited<ReturnType<typeof sessionRepository.findOwned>>>({
        id: SESSION_ID,
        userId: REGISTERED_USER_ID,
        model,
        replyMode,
      });
    const useSession = (model: string, replyMode: 'direct' | 'run') => {
      sessionRepo.findOwned.mockResolvedValue(session(model, replyMode));
    };

    it('sends no reference without a usable key', async () => {
      useSession('gpt-6-luna', 'direct');

      await send(validBody);

      expect(enqueued[0]).not.toHaveProperty('keyRefs');
    });

    it('sends the reference of a valid key for the Direct reply Model provider only', async () => {
      useSession('gpt-6-luna', 'direct');
      ownKeyRepo.findValid.mockResolvedValue([
        { id: OPENAI_KEY_ID, provider: 'openai' },
        { id: ANTHROPIC_KEY_ID, provider: 'anthropic' },
      ]);

      await send(validBody);

      expect(enqueued[0]?.keyRefs).toEqual({ openai: OPENAI_KEY_ID });
    });

    it('sends no reference for a key that is not valid, as only valid keys are looked up', async () => {
      useSession('gpt-6-luna', 'direct');
      ownKeyRepo.findValid.mockResolvedValue([]);

      await send(validBody);

      expect(ownKeyRepo.findValid).toHaveBeenCalledWith(REGISTERED_USER_ID);
      expect(enqueued[0]?.keyRefs).toBeUndefined();
    });

    it('uses the Model the caller picks to choose the provider', async () => {
      useSession('gpt-6-luna', 'direct');
      const claude = MODEL_CATALOG.find(
        (model) => model.provider === 'anthropic' && !model.retired,
      )?.id;
      ownKeyRepo.findValid.mockResolvedValue([{ id: ANTHROPIC_KEY_ID, provider: 'anthropic' }]);

      await send({ ...validBody, model: claude });

      expect(enqueued[0]?.keyRefs).toEqual({ anthropic: ANTHROPIC_KEY_ID });
    });

    it('sends the OpenAI reference on a Run job', async () => {
      useSession('gpt-6-luna', 'run');
      ownKeyRepo.findValid.mockResolvedValue([{ id: OPENAI_KEY_ID, provider: 'openai' }]);

      await send(validBody);

      expect(enqueuedRuns[0]?.keyRefs).toEqual({ openai: OPENAI_KEY_ID });
    });

    it('lets a user at the budget send a Direct reply on a valid key for its provider', async () => {
      useSession('gpt-6-luna', 'direct');
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);
      ownKeyRepo.findValid.mockResolvedValue([{ id: OPENAI_KEY_ID, provider: 'openai' }]);

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
      expect(enqueued[0]?.keyRefs).toEqual({ openai: OPENAI_KEY_ID });
    });

    it('still refuses a user at the budget whose only valid key is for another provider', async () => {
      useSession('gpt-6-luna', 'direct');
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);
      ownKeyRepo.findValid.mockResolvedValue([{ id: ANTHROPIC_KEY_ID, provider: 'anthropic' }]);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ error: 'SpendAllowanceReached' });
    });

    it('still refuses a user at the budget whose key is not valid', async () => {
      useSession('gpt-6-luna', 'direct');
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);

      expect((await send(validBody)).statusCode).toBe(403);
    });

    it('exempts a Run when the user has a valid key for every provider the Run uses', async () => {
      useSession('gpt-6-luna', 'run');
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);
      ownKeyRepo.findValid.mockResolvedValue([{ id: OPENAI_KEY_ID, provider: 'openai' }]);

      expect((await send(validBody)).statusCode).toBe(202);
    });

    it('refuses a Run at the budget when the user only has an Anthropic key', async () => {
      useSession('gpt-6-luna', 'run');
      modelCallRepo.sumCostUsd.mockResolvedValue(BUDGET);
      ownKeyRepo.findValid.mockResolvedValue([{ id: ANTHROPIC_KEY_ID, provider: 'anthropic' }]);

      expect((await send(validBody)).statusCode).toBe(403);
    });

    it('never looks up keys for a Guest', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      useSession('gpt-6-luna', 'direct');

      await send(validBody);

      expect(ownKeyRepo.findValid).not.toHaveBeenCalled();
    });
  });

  describe('Guest message allowance', () => {
    // GUEST_MESSAGE_ALLOWANCE defaults to 10 (env.ts); the count comes live from Postgres.
    const CAP = env.GUEST_MESSAGE_ALLOWANCE;

    it('lets a Guest under the cap send', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      messageRepo.countPromptsByOwner.mockResolvedValue(CAP - 1);

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
      expect(enqueued).toHaveLength(1);
    });

    it('rejects a Guest at the cap with the typed 403 MessageAllowanceReached, persisting nothing', async () => {
      mockedGetSession.mockResolvedValue(guestSession() as never);
      messageRepo.countPromptsByOwner.mockResolvedValue(CAP);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(res.json()).toEqual({
        success: false,
        error: 'MessageAllowanceReached',
        message: `Message allowance exceeded: a Guest can send at most ${CAP} messages.`,
      });
      expect(messageRepo.createTx).not.toHaveBeenCalled();
      expect(enqueued).toEqual([]);
    });

    it('caps a Registered user whose email is unverified like a Guest', async () => {
      mockedGetSession.mockResolvedValue(unverifiedSession() as never);
      messageRepo.countPromptsByOwner.mockResolvedValue(CAP);

      const res = await send(validBody);

      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({ error: 'MessageAllowanceReached' });
    });

    it('leaves a verified Registered user uncapped, never counting their messages', async () => {
      messageRepo.countPromptsByOwner.mockResolvedValue(CAP + 100);

      const res = await send(validBody);

      expect(res.statusCode).toBe(202);
      expect(messageRepo.countPromptsByOwner).not.toHaveBeenCalled();
    });

    it('rejects a request with no authenticated session', async () => {
      mockedGetSession.mockResolvedValue(null);

      const res = await send(validBody);

      expect(res.statusCode).toBe(401);
      expect(enqueued).toEqual([]);
    });
  });

  it('rate-limits sends to 10 a minute from one address', async () => {
    const remoteAddress = uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await send(validBody, { remoteAddress })).statusCode);
    }

    expect(statuses.slice(0, 10).every((status) => status === 202)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

describe('GET /api/chat/message-allowance', () => {
  const CAP = env.GUEST_MESSAGE_ALLOWANCE;

  const getAllowance = async (): Promise<LightMyRequestResponse> =>
    app.inject({ method: 'GET', url: '/api/chat/message-allowance', remoteAddress: uniqueIp() });

  it("reports a Guest's limit, live count and what is left", async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
    messageRepo.countPromptsByOwner.mockResolvedValue(3);

    const res = await getAllowance();

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ metered: true, limit: CAP, used: 3, remaining: CAP - 3 });
  });

  it('answers metered false for a verified Registered user, never counting', async () => {
    const res = await getAllowance();

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ metered: false });
    expect(messageRepo.countPromptsByOwner).not.toHaveBeenCalled();
  });

  it('agrees with the send path: 0 remaining here is a 403 there', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);
    messageRepo.countPromptsByOwner.mockResolvedValue(CAP);

    const read = await getAllowance();
    const sent = await send(validBody);

    expect(read.json()).toMatchObject({ metered: true, remaining: 0 });
    expect(sent.statusCode).toBe(403);
  });

  it('rejects a request with no authenticated session with the 401 envelope', async () => {
    mockedGetSession.mockResolvedValue(null);

    const res = await getAllowance();

    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ success: false, error: 'Unauthorized' });
  });
});

describe('answering a Clarifying question', () => {
  const TRIGGER_ID = '99999999-9999-4999-8999-999999999999';
  const QUESTION_ID = '88888888-8888-4888-8888-888888888888';
  const waiting = () =>
    runRepo.claimWaitingTx.mockResolvedValue({
      id: RUN_ID,
      messageId: TRIGGER_ID,
      questionMessageId: QUESTION_ID,
    });

  it('persists the Message as the answer linked to the Run, and answers 202 with a new stream', async () => {
    waiting();

    const res = await send(validBody);

    expect(res.statusCode).toBe(202);
    expect(res.json()).toEqual({
      messageId: MESSAGE_ID,
      streamId: expect.stringMatching(UUID),
      runId: RUN_ID,
    });
    expect(messageRepo.createTx).toHaveBeenCalledWith(
      fakeTx,
      expect.objectContaining({ role: 'user', runId: RUN_ID }),
    );
    expect(runRepo.createTx).not.toHaveBeenCalled();
  });

  it('removes the timeout job of the question it answers and enqueues the resume job with the answer, whatever the mode', async () => {
    waiting();

    const res = await send(validBody);

    expect(removeClarifyingQuestionTimeout).toHaveBeenCalledWith(QUESTION_ID, expect.anything());
    expect(enqueuedRuns).toEqual([
      {
        userId: REGISTERED_USER_ID,
        sessionId: SESSION_ID,
        messageId: TRIGGER_ID,
        streamId: res.json<{ streamId: string }>().streamId,
        runId: RUN_ID,
        resume: { answerMessageId: MESSAGE_ID },
      },
    ]);
    expect(enqueued).toEqual([]);
  });

  it('still resumes a claimed Run with no question found, with no timeout job to remove', async () => {
    runRepo.claimWaitingTx.mockResolvedValue({
      id: RUN_ID,
      messageId: TRIGGER_ID,
      questionMessageId: null,
    });

    await send(validBody);

    expect(removeClarifyingQuestionTimeout).not.toHaveBeenCalled();
    expect(enqueuedRuns).toHaveLength(1);
  });

  it('is an ordinary Message when the timeout got to the Run first', async () => {
    const res = await send(validBody);

    expect(res.json()).toEqual({ messageId: MESSAGE_ID, streamId: expect.stringMatching(UUID) });
    expect(messageRepo.createTx).toHaveBeenCalledWith(
      fakeTx,
      expect.not.objectContaining({ runId: expect.anything() }),
    );
    expect(removeClarifyingQuestionTimeout).not.toHaveBeenCalled();
    expect(enqueued).toHaveLength(1);
    expect(enqueuedRuns).toEqual([]);
  });

  it('counts against the Message allowance, which is checked before the answer is persisted', async () => {
    mockedGetSession.mockResolvedValue(unverifiedSession() as never);
    messageRepo.countPromptsByOwner.mockResolvedValue(Number.MAX_SAFE_INTEGER);
    waiting();

    const res = await send(validBody);

    expect(res.statusCode).toBe(403);
    expect(runRepo.claimWaitingTx).not.toHaveBeenCalled();
  });
});

describe('GET /api/chat/spend-allowance', () => {
  const getAllowance = async (): Promise<LightMyRequestResponse> =>
    app.inject({ method: 'GET', url: '/api/chat/spend-allowance', remoteAddress: uniqueIp() });

  it('reports what a verified user has left and when it resets', async () => {
    modelCallRepo.sumCostUsd.mockResolvedValue(0.25);

    const res = await getAllowance();

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      capped: true,
      limit: env.SPEND_ALLOWANCE_USD,
      used: 0.25,
      remaining: env.SPEND_ALLOWANCE_USD - 0.25,
    });
  });

  it('answers capped false for a Metered user', async () => {
    mockedGetSession.mockResolvedValue(guestSession() as never);

    const res = await getAllowance();

    expect(res.json()).toEqual({ capped: false });
  });
});

describe('telling the User’s other tabs that a reply started', () => {
  const publish = vi.mocked(redis.pubsub.publish);

  const replies = [
    { kind: 'a Direct reply', enqueue: vi.mocked(enqueueDirectReply), plan: () => undefined },
    {
      kind: 'a Run',
      enqueue: vi.mocked(enqueueRun),
      plan: () =>
        sessionRepo.findOwned.mockResolvedValue(
          fromPartial({
            id: SESSION_ID,
            userId: REGISTERED_USER_ID,
            model: 'gpt-6-luna',
            parameters: {},
            replyMode: 'run',
          }),
        ),
    },
    {
      kind: 'a waiting Run’s answer',
      enqueue: vi.mocked(enqueueRun),
      plan: () =>
        runRepo.claimWaitingTx.mockResolvedValue({
          id: RUN_ID,
          messageId: MESSAGE_ID,
          questionMessageId: null,
        }),
    },
  ];

  it.each(replies)('publishes reply.changed to the owner once $kind is enqueued', async (reply) => {
    reply.plan();

    expect((await send(validBody)).statusCode).toBe(202);

    expect(publish).toHaveBeenCalledOnce();
    const [channel, message] = publish.mock.calls[0] ?? [];
    expect(channel).toBe(liveChannel(REGISTERED_USER_ID));
    expect(parseLiveMessage(message ?? '')).toEqual({
      kind: 'event',
      event: JSON.stringify({
        type: 'reply.changed',
        sessionId: SESSION_ID,
      }),
    });
    expect(reply.enqueue.mock.invocationCallOrder[0]).toBeLessThan(
      publish.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it.each(replies)('publishes nothing when $kind cannot be enqueued', async (reply) => {
    reply.plan();
    reply.enqueue.mockRejectedValueOnce(new Error('Connection is closed.'));

    expect((await send(validBody)).statusCode).toBe(500);

    expect(publish).not.toHaveBeenCalled();
  });

  it('still answers 202 when the publish fails', async () => {
    publish.mockRejectedValueOnce(new Error('Connection is closed.'));

    expect((await send(validBody)).statusCode).toBe(202);
  });
});
