import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockMode } from '@nebula-chat/contracts';
import { captureLogger } from '@nebula-chat/otel/testing';
import { streamChat } from '@worker/directReplies/streamChat';
import { createDirectReplyProcessor } from '@worker/jobs/directReply';
import {
  memoryCache,
  memoryLedger,
  memoryStore,
  memoryStream,
} from '@worker/jobs/tests/replyFakes';
import { memoryPublisher } from '@worker/live/tests/liveFakes';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import { createMockProvider } from '@worker/mock/mockProvider';
import { createKeyResolver } from '@worker/ownKeys/keyResolver';
import type { KeyResolverFactory } from '@worker/ownKeys/keyResolver';
import {
  cryptoFor,
  encryptOwnKey,
  generateKeyPair,
  memoryOwnKeys,
} from '@worker/ownKeys/tests/ownKeyFakes';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';
const MESSAGE_ID = '33333333-3333-4333-8333-333333333333';
const STREAM_ID = '44444444-4444-4444-8444-444444444444';
const OWN_KEY_ID = '55555555-5555-4555-8555-555555555555';

const payload = {
  userId: USER_ID,
  sessionId: SESSION_ID,
  messageId: MESSAGE_ID,
  streamId: STREAM_ID,
};

const prompts = {
  directReply: 'You are the Direct reply prompt.',
  language: '',
  session: '',
  orchestrator: '',
  analyst: '',
  critic: '',
  researcher: '',
  output: '',
};

let provider: ReturnType<typeof createMockProvider>;
let baseUrl: ReturnType<typeof vi.fn<() => Promise<string>>>;
let db: ReturnType<typeof memoryStore>;
let redis: ReturnType<typeof memoryStream>;
let ledger: ReturnType<typeof memoryLedger>;
let responses: ReturnType<typeof memoryCache>;
let requested: string[];
const realFetch = globalThis.fetch;

// The real provider clients run here; a request to anywhere but loopback is recorded and refused.
beforeEach(() => {
  provider = createMockProvider();
  baseUrl = vi.fn(() => provider.baseUrl());
  db = memoryStore();
  redis = memoryStream();
  ledger = memoryLedger();
  responses = memoryCache();
  requested = [];
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    requested.push(url.hostname);
    // A 401, since the clients retry a network error.
    return url.hostname === '127.0.0.1'
      ? realFetch(input, init)
      : Response.json({ error: { message: 'Refused' } }, { status: 401 });
  });
  db.messages.push({ id: MESSAGE_ID, sessionId: SESSION_ID, role: 'user', content: 'Anything' });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await provider.stop();
});

const session = (model: string, mock: boolean) =>
  db.sessions.set(SESSION_ID, { id: SESSION_ID, userId: USER_ID, model, mock });

const reply = (
  mode: MockMode,
  {
    data = payload,
    keys = operatorKeyResolver({ openai: 'sk-real', anthropic: 'sk-ant-real' }),
  }: { data?: object; keys?: KeyResolverFactory } = {},
) =>
  createDirectReplyProcessor({
    store: db.store,
    stream: redis.stream,
    pubsub: memoryPublisher().pubsub,
    cache: responses.cache,
    ledger: ledger.ledger,
    streamChat,
    prompts,
    keys,
    mock: { mode, baseUrl },
    logger: captureLogger().logger,
  })({ id: 'job-1', data });

const streamed = () => redis.events.get(STREAM_ID) ?? [];
const text = () =>
  streamed()
    .map((event) => (event.type === 'token' ? event.token : ''))
    .join('');

describe('a Direct reply in a Mock Session', () => {
  it.each([
    ['openai', 'gpt-6-luna'],
    ['anthropic', 'claude-haiku-4-5'],
    // Thinks by default, so its client asks for adaptive thinking.
    ['anthropic', 'claude-opus-5-6'],
  ])(
    'streams, persists and records a %s reply from %s like a real one, for free',
    async (name, model) => {
      session(model, true);

      await reply('admin');

      expect(text()).toContain('mock reply');
      expect(streamed().slice(-2)).toEqual([
        { type: 'usage', promptTokens: 120, completionTokens: 80, totalTokens: 200 },
        { type: 'end' },
      ]);
      expect(db.created).toEqual([
        { id: STREAM_ID, sessionId: SESSION_ID, content: text(), tokenCount: 200 },
      ]);
      expect(ledger.calls).toMatchObject([
        {
          provider: name,
          model,
          mock: true,
          costUsd: 0,
          inputTokens: 120,
          outputTokens: 80,
          tokensEstimated: false,
          outcome: 'completed',
          ownKey: false,
          messageId: STREAM_ID,
        },
      ]);
      expect(new Set(requested)).toEqual(new Set(['127.0.0.1']));
    },
  );

  it('answers any Session from the script when mock is the only mode, without a provider key', async () => {
    session('gpt-6-luna', false);

    await reply('only', { keys: operatorKeyResolver({}) });

    expect(text()).toContain('mock reply');
    expect(ledger.calls).toMatchObject([{ mock: true, costUsd: 0 }]);
  });

  it('stays mock when its job runs again', async () => {
    session('gpt-6-luna', true);

    await reply('admin');
    responses.entries.clear();
    await reply('admin');

    expect(baseUrl).toHaveBeenCalledTimes(2);
    expect(new Set(requested)).toEqual(new Set(['127.0.0.1']));
  });

  it('never reads or marks the Own key its job names', async () => {
    session('gpt-6-luna', true);
    const pair = generateKeyPair();
    const own = memoryOwnKeys();
    own.add(OWN_KEY_ID, {
      userId: USER_ID,
      provider: 'openai',
      ciphertext: encryptOwnKey(pair.publicKey, 'sk-own'),
    });
    const find = vi.spyOn(own.store, 'find');
    const keys = createKeyResolver(
      { openai: 'sk-real' },
      { store: own.store, crypto: cryptoFor({ 1: pair }) },
    );

    await reply('admin', { keys, data: { ...payload, keyRefs: { openai: OWN_KEY_ID } } });

    expect(text()).toContain('mock reply');
    expect(find).not.toHaveBeenCalled();
    expect(own.rows.get(OWN_KEY_ID)?.status).toBe('valid');
  });

  it('fails with a clear error once mock is off, calling no provider', async () => {
    session('gpt-6-luna', true);

    await reply('off');

    expect(streamed()).toEqual([
      {
        type: 'error',
        success: false,
        error: 'Conflict',
        message: 'This is a Mock Session, and Mock Sessions are turned off.',
      },
      { type: 'end' },
    ]);
    expect(requested).toEqual([]);
    expect(baseUrl).not.toHaveBeenCalled();
    expect(ledger.calls).toEqual([]);
  });

  it('fails, never falling back to the real provider, when the script cannot be served', async () => {
    session('gpt-6-luna', true);
    baseUrl.mockRejectedValue(new Error('no free port'));

    await reply('admin');

    expect(streamed().map((event) => event.type)).toEqual(['error', 'end']);
    expect(requested).toEqual([]);
  });

  it('replays its own repeated prompt as a mock call, but never for a real reply', async () => {
    session('gpt-6-luna', false);
    await reply('only');
    await reply('only', { data: { ...payload, streamId: OWN_KEY_ID } });
    expect(ledger.calls).toMatchObject([
      { cached: false, mock: true },
      { cached: true, mock: true, costUsd: 0 },
    ]);

    // The setting changes back: the same Session is real again, and must not replay the script.
    requested = [];
    await reply('admin', { data: { ...payload, streamId: MESSAGE_ID } });
    expect(requested).toContain('api.openai.com');
  });
});
