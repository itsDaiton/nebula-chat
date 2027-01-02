import { MemorySaver } from '@langchain/langgraph';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_SCENARIOS } from '@nebula-chat/contracts';
import type { MockScenarioId } from '@nebula-chat/contracts';
import { captureLogger } from '@nebula-chat/otel/testing';
import { createRunProcessor } from '@worker/jobs/run';
import { memoryLedger, memoryStream } from '@worker/jobs/tests/replyFakes';
import { memoryRuns, memorySteps } from '@worker/jobs/tests/runFakes';
import { memoryPublisher } from '@worker/live/tests/liveFakes';
import { createLLM } from '@worker/llm/create';
import { loadPrompts } from '@worker/llm/prompts';
import { invokeStructured } from '@worker/llm/structuredOutput';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import { createMockProvider } from '@worker/mock/provider';
import type { RunDeps } from '@worker/runs/execute';
import { webFetchTool } from '@worker/tools/webFetch';
import { webSearchTool } from '@worker/tools/webSearch';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const ANSWER_ID = '88888888-8888-4888-8888-888888888888';

/** One Run's ids, so several can play at once. */
const idsOf = (n: number) => ({
  userId: USER_ID,
  sessionId: `2222222${n}-2222-4222-8222-222222222222`,
  messageId: `3333333${n}-3333-4333-8333-333333333333`,
  streamId: `4444444${n}-4444-4444-8444-444444444444`,
  runId: `5555555${n}-5555-4555-8555-555555555555`,
});
const RUN = idsOf(1);

const prompts = loadPrompts();
const limits = {
  turnCap: 6,
  parallelDelegates: 4,
  tokenBudget: 60_000,
  handoffThreshold: 0.85,
  delegateTimeoutMs: 60_000,
  delegateToolCallCap: 6,
};

const realFetch = globalThis.fetch;
let provider: ReturnType<typeof createMockProvider>;
let db: ReturnType<typeof memoryRuns>;
let stepRows: ReturnType<typeof memorySteps>;
let redis: ReturnType<typeof memoryStream>;
let ledger: ReturnType<typeof memoryLedger>;
let checkpointer: MemorySaver;
let requested: string[];
let questions: string[];

// The real provider clients and web tools run here; a request to anywhere but loopback is recorded and refused.
beforeEach(() => {
  provider = createMockProvider(prompts);
  db = memoryRuns();
  stepRows = memorySteps();
  redis = memoryStream();
  ledger = memoryLedger();
  checkpointer = new MemorySaver();
  requested = [];
  questions = [];
  vi.stubGlobal('fetch', async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    requested.push(url.hostname);
    return url.hostname === '127.0.0.1'
      ? realFetch(input, init)
      : Response.json({ error: { message: 'Refused' } }, { status: 401 });
  });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  await provider.stop();
});

const promptOf = (id: MockScenarioId) => MOCK_SCENARIOS.find((s) => s.id === id)!.prompt;

const queue = (content: string, ids = RUN, mock = true) => {
  const { runId, userId, sessionId, messageId } = ids;
  db.runs.set(runId, { id: runId, userId, mock, status: 'queued', brief: null, tokensUsed: 0 });
  db.messages.push({ id: messageId, sessionId, role: 'user', content });
};

const web = (baseUrl: string | undefined) => ({
  apiKey: 'tvly-real',
  keyless: false,
  fetch: globalThis.fetch,
  timeoutMs: 5_000,
  baseUrl,
});

const execute = (
  data: object = RUN,
  { attempts = 1, attemptsMade = 0, ...overrides }: Partial<RunDeps> & Record<string, unknown> = {},
) =>
  createRunProcessor({
    runs: db.store,
    steps: stepRows.store,
    stream: redis.stream,
    pubsub: memoryPublisher().pubsub,
    ledger: ledger.ledger,
    checkpointer,
    models: { structured: (request) => invokeStructured(request), chat: createLLM },
    prompts,
    keys: operatorKeyResolver({ openai: 'sk-real' }),
    logger: captureLogger().logger,
    toolbox: (baseUrl) => ({
      web_search: webSearchTool({ ...web(baseUrl), maxResults: 5 }),
      web_fetch: webFetchTool({ ...web(baseUrl), maxChars: 12_000 }),
    }),
    limits,
    runTimeoutMs: 60_000,
    mock: { mode: 'admin', baseUrl: provider.baseUrl },
    scheduleQuestionTimeout: async (_runId, questionMessageId) => {
      questions.push(questionMessageId);
    },
    ...overrides,
  })({
    id: 'job-1',
    data,
    attemptsMade: Number(attemptsMade),
    opts: { attempts: Number(attempts) },
  });

const play = async (id: MockScenarioId) => {
  queue(promptOf(id));
  await execute();
};

const statusOf = ({ runId } = RUN) => db.runs.get(runId)?.status;
const answerOf = ({ streamId } = RUN) => db.created.find((m) => m.id === streamId)?.content;
const stepsOf = (phase: string, { runId } = RUN) =>
  [...stepRows.steps.values()].filter((step) => step.runId === runId && step.phase === phase);
const eventTypes = ({ streamId } = RUN) => (redis.events.get(streamId) ?? []).map((e) => e.type);
const onlyTheFakeWasCalled = () => expect(new Set(requested)).toEqual(new Set(['127.0.0.1']));

describe('a Run in a Mock Session', () => {
  it('delegates to two Agents in one turn and ends completed with an answer', async () => {
    await play('run');

    expect(statusOf()).toBe('completed');
    expect(answerOf()).toContain('mock Run');
    expect(stepsOf('delegate')).toMatchObject([
      { name: 'analyst', turn: 1, status: 'completed' },
      { name: 'critic', turn: 1, status: 'completed' },
    ]);
    onlyTheFakeWasCalled();
  });

  it('records every Model call as mock and free, with its tokens', async () => {
    await play('run');

    const modelSteps = [...stepRows.steps.values()].filter((step) => step.phase !== 'tool');
    expect(ledger.calls).toHaveLength(modelSteps.length);
    for (const call of ledger.calls) {
      expect(call).toMatchObject({ mock: true, costUsd: 0, ownKey: false, tokensEstimated: false });
      expect(call.inputTokens).toBeGreaterThan(0);
      expect(call.outputTokens).toBeGreaterThan(0);
    }
  });

  it('plays the normal Run for any other text, also later in the Session', async () => {
    db.messages.push(
      { id: 'm-1', sessionId: RUN.sessionId, role: 'user', content: promptOf('run-failed') },
      { id: 'm-2', sessionId: RUN.sessionId, role: 'assistant', content: 'Earlier answer' },
    );
    queue('What is the weather like?');
    db.messages.reverse();

    await execute();

    expect(statusOf()).toBe('completed');
    expect(stepsOf('intake').map((step) => step.name)).toEqual(['language', 'session']);
    expect(stepsOf('delegate')).toHaveLength(2);
  });

  it('searches the web and reads pages as tool Steps, and cites them', async () => {
    await play('run-web');

    expect(statusOf()).toBe('completed');
    const tools = stepsOf('tool');
    expect(tools.map((step) => [step.name, step.status])).toEqual([
      ['web_search', 'completed'],
      ['web_fetch', 'completed'],
      ['web_fetch', 'completed'],
    ]);
    const urls = tools.slice(1).map((step) => (step.input as { url: string }).url);
    for (const url of urls) {
      expect(JSON.stringify(tools[0]?.output)).toContain(url);
      expect(answerOf()).toContain(url);
    }
    onlyTheFakeWasCalled();
  });

  it('waits on its question, then completes from the answer in a new job', async () => {
    await play('run-question');

    expect(statusOf()).toBe('waiting');
    expect(eventTypes()).toContain('run-waiting');
    expect(questions).toEqual([db.created[0]?.id]);

    db.messages.unshift({
      id: ANSWER_ID,
      sessionId: RUN.sessionId,
      role: 'user',
      content: 'The short one',
    });
    // Another process: its own fake, with nothing carried over but the stored Run.
    await provider.stop();
    provider = createMockProvider(prompts);
    await execute({ ...RUN, resume: { answerMessageId: ANSWER_ID } });

    expect(statusOf()).toBe('completed');
    expect(answerOf()).toContain('The short one');
    onlyTheFakeWasCalled();
  });

  it('ends partial when its question is left unanswered', async () => {
    await play('run-question');
    await execute({ ...RUN, resume: { answerMessageId: null } });

    expect(statusOf()).toBe('partial');
    expect(answerOf()).toContain('no answer');
  });

  it('carries on without a failing delegate and ends partial', async () => {
    await play('run-partial');

    expect(statusOf()).toBe('partial');
    expect(answerOf()).toBeTruthy();
    expect(stepsOf('delegate')).toMatchObject([
      { name: 'analyst', status: 'completed' },
      { name: 'critic', status: 'failed' },
    ]);
  });

  it('fails on its first try, although its job has more', async () => {
    queue(promptOf('run-failed'));
    await execute(RUN, { attempts: 3 });

    expect(statusOf()).toBe('failed');
    expect(eventTypes().slice(-3)).toEqual(['error', 'run-finished', 'end']);
    expect(stepsOf('delegate')).toMatchObject([{ status: 'completed' }]);
    expect(stepsOf('output')).toMatchObject([{ status: 'failed', attempt: 1 }]);
  });

  it('stays mock when its job is tried again', async () => {
    queue(promptOf('run'));
    const start = stepRows.store.start;
    const crashing = vi
      .fn(start)
      .mockImplementation((step) =>
        step.phase === 'output' ? Promise.reject(new Error('Postgres went away')) : start(step),
      );

    await expect(
      execute(RUN, { attempts: 3, steps: { ...stepRows.store, start: crashing } }),
    ).rejects.toThrow('Postgres went away');
    await execute(RUN, { attempts: 3, attemptsMade: 1 });

    expect(statusOf()).toBe('completed');
    expect(ledger.calls.every((call) => call.mock)).toBe(true);
    onlyTheFakeWasCalled();
  });

  it('keeps Runs that play at once apart', async () => {
    const [normal, web_, partial] = [idsOf(1), idsOf(2), idsOf(3)];
    queue(promptOf('run'), normal);
    queue(promptOf('run-web'), web_);
    queue(promptOf('run-partial'), partial);

    await Promise.all([execute(normal), execute(web_), execute(partial)]);

    expect([normal, web_, partial].map((ids) => statusOf(ids))).toEqual([
      'completed',
      'completed',
      'partial',
    ]);
    expect(stepsOf('tool', normal)).toEqual([]);
    expect(stepsOf('tool', web_)).toHaveLength(3);
    expect(new Set([normal, web_, partial].map((ids) => answerOf(ids))).size).toBe(3);
  });

  it('leaves a real Run on the real providers', async () => {
    queue(promptOf('run'), RUN, false);

    await execute();

    expect(new Set(requested)).toEqual(new Set(['api.openai.com']));
    expect(ledger.calls.some((call) => call.mock)).toBe(false);
  });
});
