import { AIMessage, ToolMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { MemorySaver } from '@langchain/langgraph';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getModel } from '@nebula-chat/contracts';
import type { ReplyStreamEvent } from '@nebula-chat/contracts';
import { TooManyRequestsError } from '@nebula-chat/errors';
import { captureLogger, captureSpans, eventLines, LEVEL } from '@nebula-chat/otel/testing';
import { liveChannel } from '@nebula-chat/redis';
import { createKeyResolver } from '@worker/ownKeys/keyResolver';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import {
  cryptoFor,
  encryptOwnKey,
  generateKeyPair,
  memoryOwnKeys,
} from '@worker/ownKeys/tests/ownKeyFakes';
import { memoryPublisher } from '@worker/live/tests/liveFakes';
import { createRunProcessor } from '@worker/jobs/run';
import { memoryLedger, memoryStream } from '@worker/jobs/tests/replyFakes';
import {
  delegatingOnce,
  failingChat,
  memoryRuns,
  memorySteps,
  neverHandingOff,
  orchestratorReply,
  scriptedModels,
} from '@worker/jobs/tests/runFakes';
import type { DelegateTurn, OrchestratorScript } from '@worker/jobs/tests/runFakes';
import type { RunDeps } from '@worker/runs/executeRun';
import type { RunStore } from '@worker/runs/stores/runStore';
import type { RunLimits } from '@worker/runs/runLimits';
import type { RunModels } from '@worker/runs/runModels';
import type { StepStore } from '@worker/runs/stores/stepStore';
import { webFetchTool } from '@worker/tools/webFetch';
import { webSearchTool } from '@worker/tools/webSearch';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';
const MESSAGE_ID = '33333333-3333-4333-8333-333333333333';
const STREAM_ID = '44444444-4444-4444-8444-444444444444';
const RUN_ID = '55555555-5555-4555-8555-555555555555';
const ANSWER_ID = '88888888-8888-4888-8888-888888888888';
const OTHER_USER_ID = '66666666-6666-4666-8666-666666666666';

const payload = {
  userId: USER_ID,
  sessionId: SESSION_ID,
  messageId: MESSAGE_ID,
  streamId: STREAM_ID,
  runId: RUN_ID,
};

const DETECTED = { language: 'Czech', englishRestatement: 'How much is two plus two?' };
const SUMMARISED = { summary: 'The user greeted the assistant.' };
const ANSWER = ['Dva', ' plus dva', ' jsou čtyři.'];

const prompts = {
  directReply: 'Direct reply prompt',
  language: 'Language detection prompt',
  session: 'Session summary prompt',
  orchestrator: 'Orchestrator prompt',
  analyst: 'Analyst prompt',
  critic: 'Critic prompt',
  researcher: 'Researcher prompt',
  output: 'Output prompt',
};

const LIMITS: RunLimits = {
  turnCap: 6,
  parallelDelegates: 4,
  tokenBudget: 60_000,
  handoffThreshold: 0.85,
  delegateTimeoutMs: 60_000,
  delegateToolCallCap: 3,
};

const SEARCH_RESULTS = {
  results: [
    {
      title: 'CZK exchange rate',
      url: 'https://example.com/czk',
      content: 'The koruna traded at 24.3 per euro.',
    },
  ],
};

// Tavily answers every search and extraction; web_fetch refuses a non-HTTP(S) URL before asking it.
const fakeToolbox = (searches: string[]) => {
  const tavily = (async (url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    if (url.endsWith('/extract')) {
      return Response.json({
        results: [{ url: body.urls[0], raw_content: 'The page text.' }],
        failed_results: [],
      });
    }
    searches.push(body.query);
    return Response.json(SEARCH_RESULTS);
  }) as typeof fetch;
  return {
    web_search: webSearchTool({
      apiKey: 'tvly-test',
      keyless: false,
      fetch: tavily,
      timeoutMs: 1_000,
      maxResults: 5,
    }),
    web_fetch: webFetchTool({
      apiKey: 'tvly-test',
      keyless: false,
      fetch: tavily,
      timeoutMs: 1_000,
      maxChars: 1_000,
    }),
  };
};

const spans = captureSpans();
afterAll(() => spans.stop());

let db: ReturnType<typeof memoryRuns>;
let stepRows: ReturnType<typeof memorySteps>;
let redis: ReturnType<typeof memoryStream>;
let ledger: ReturnType<typeof memoryLedger>;
let live: ReturnType<typeof memoryPublisher>;
let log: ReturnType<typeof captureLogger>;
let checkpointer: MemorySaver;
let searches: string[];
let scheduledTimeouts: { runId: string; questionMessageId: string }[];

const run = (
  models: RunModels,
  data: unknown = payload,
  overrides: Partial<
    Pick<
      RunDeps,
      'stream' | 'runTimeoutMs' | 'cancelPollMs' | 'steps' | 'runs' | 'keys' | 'mockMode'
    >
  > & {
    limits?: Partial<RunLimits>;
    /** BullMQ's view of the job: tries made before this one, and how many it gets in all. */
    attemptsMade?: number;
    attempts?: number;
  } = {},
) =>
  createRunProcessor({
    runs: db.store,
    steps: stepRows.store,
    stream: redis.stream,
    pubsub: live.pubsub,
    ledger: ledger.ledger,
    checkpointer,
    models,
    prompts,
    keys: operatorKeyResolver({ openai: 'sk-openai' }),
    logger: log.logger,
    toolbox: fakeToolbox(searches),
    runTimeoutMs: 60_000,
    cancelPollMs: 10_000,
    mockMode: 'off',
    scheduleQuestionTimeout: async (runId, questionMessageId) => {
      scheduledTimeouts.push({ runId, questionMessageId });
    },
    ...overrides,
    limits: { ...LIMITS, ...overrides.limits },
  })({
    id: 'job-1',
    data,
    attemptsMade: overrides.attemptsMade ?? 0,
    opts: { attempts: overrides.attempts ?? 1 },
  });

const streamed = (): ReplyStreamEvent[] => redis.events.get(STREAM_ID) ?? [];
const types = () => streamed().map((event) => event.type);
const stepEvents = () =>
  streamed().filter((e) => e.type === 'step-started' || e.type === 'step-finished');
const steps = () => [...stepRows.steps.values()];
const stepNamed = (name: string) => steps().find((step) => step.name === name)!;
const checkpointsOf = async (threadId: string) => {
  const found = [];
  for await (const checkpoint of checkpointer.list({ configurable: { thread_id: threadId } })) {
    found.push(checkpoint);
  }
  return found;
};

const INTAKE = { language: DETECTED, session: SUMMARISED };
const happyModels = () => scriptedModels(INTAKE, ANSWER);
const stepsIn = (phase: string) => steps().filter((step) => step.phase === phase);
const outputHuman = (models: ReturnType<typeof scriptedModels>) =>
  models.chatCalls[0]?.messages[1]?.text ?? '';
const orchestratorTurns = (models: ReturnType<typeof scriptedModels>) =>
  models.agentCalls.filter((c) => c.agent === 'orchestrator');

const reset = () => {
  spans.reset();
  db = memoryRuns();
  stepRows = memorySteps();
  redis = memoryStream();
  live = memoryPublisher();
  ledger = memoryLedger();
  log = captureLogger();
  checkpointer = new MemorySaver();
  searches = [];
  scheduledTimeouts = [];
  db.runs.set(RUN_ID, {
    id: RUN_ID,
    userId: USER_ID,
    status: 'queued',
    brief: null,
    tokensUsed: 0,
  });
  db.messages.push(
    { id: 'm-1', sessionId: SESSION_ID, role: 'user', content: 'Ahoj' },
    { id: 'm-2', sessionId: SESSION_ID, role: 'assistant', content: 'Ahoj! Jak pomohu?' },
    { id: MESSAGE_ID, sessionId: SESSION_ID, role: 'user', content: 'Kolik je dva plus dva?' },
  );
};
beforeEach(reset);

describe('the Run job', () => {
  it('tells the owner’s tabs that the Session’s reply ended', async () => {
    await run(happyModels().models);

    expect(live.published).toEqual([
      { channel: liveChannel(USER_ID), event: { type: 'reply.changed', sessionId: SESSION_ID } },
    ]);
  });

  it('ends completed, its answer persisted as an assistant Message linked to the Run', async () => {
    await run(happyModels().models);

    expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'completed' });
    expect(db.created).toEqual([
      {
        id: STREAM_ID,
        sessionId: SESSION_ID,
        runId: RUN_ID,
        content: 'Dva plus dva jsou čtyři.',
        tokenCount: expect.any(Number),
      },
    ]);
  });

  it('streams Step events, then the answer’s tokens inside the Output Step, then the Run’s status and end', async () => {
    await run(happyModels().models);

    const events = streamed();
    const outputStart = events.findIndex((e) => e.type === 'step-started' && e.phase === 'output');
    const earlierEvents = events.slice(0, outputStart);
    // Two Intake Steps, two Orchestrator turns and their two delegate Steps all finish first.
    expect(earlierEvents.filter((e) => e.type === 'step-finished')).toHaveLength(6);
    const answer = events.slice(outputStart + 1, -3);
    expect(answer.map((e) => (e.type === 'token' ? e.token : e.type)).join('')).toBe(
      ANSWER.join(''),
    );
    expect(events.slice(-3)).toEqual([
      { type: 'step-finished', stepId: stepNamed('output').id, status: 'completed' },
      { type: 'run-finished', runId: RUN_ID, status: 'completed' },
      { type: 'end' },
    ]);
  });

  it('announces each Step’s first attempt with its phase, Agent and label', async () => {
    await run(happyModels().models);

    const started = stepEvents().filter((e) => e.type === 'step-started');
    expect(started).toEqual(
      expect.arrayContaining([
        {
          type: 'step-started',
          stepId: stepNamed('language').id,
          attempt: 1,
          phase: 'intake',
          agent: 'language',
          label: 'Detecting the language',
          turn: 0,
          parentStepId: null,
        },
        {
          type: 'step-started',
          stepId: stepNamed('session').id,
          attempt: 1,
          phase: 'intake',
          agent: 'session',
          label: 'Summarising the Session',
          turn: 0,
          parentStepId: null,
        },
        {
          type: 'step-started',
          stepId: stepNamed('output').id,
          attempt: 1,
          phase: 'output',
          agent: 'output',
          label: 'Writing the answer',
          turn: 0,
          parentStepId: null,
        },
      ]),
    );
    expect(started).toHaveLength(7);
  });

  it('never streams an Intake Agent’s model output as the answer', async () => {
    await run(happyModels().models);

    const tokens = streamed().filter((e) => e.type === 'token');
    expect(tokens.map((e) => (e.type === 'token' ? e.token : '')).join('')).toBe(ANSWER.join(''));
  });

  it('persists a completed Step per Intake Agent, Orchestrator turn, delegate and the Output Agent, in full', async () => {
    await run(happyModels().models);

    expect(steps().map((step) => step.phase)).toEqual([
      'intake',
      'intake',
      'orchestrator',
      'delegate',
      'delegate',
      'orchestrator',
      'output',
    ]);
    expect(steps().every((step) => step.status === 'completed')).toBe(true);
    expect(stepNamed('language')).toMatchObject({
      runId: RUN_ID,
      phase: 'intake',
      attempt: 1,
      status: 'completed',
      input: {
        model: 'gpt-6-luna',
        parameters: { effort: 'none', temperature: 0, maxOutput: 128_000 },
        system: 'Language detection prompt',
        human: 'Kolik je dva plus dva?',
      },
      output: DETECTED,
      tokens: 50,
    });
    expect(stepNamed('session')).toMatchObject({
      phase: 'intake',
      status: 'completed',
      input: { human: expect.stringContaining('Assistant: Ahoj! Jak pomohu?') },
      output: SUMMARISED,
    });
    expect(stepNamed('output')).toMatchObject({
      phase: 'output',
      status: 'completed',
      output: { answer: 'Dva plus dva jsou čtyři.' },
      tokens: expect.any(Number),
    });
  });

  it('runs the Intake Agents concurrently', async () => {
    const models = happyModels();

    await run(models.models);

    expect(models.maxInFlight()).toBe(2);
  });

  it('stores the Brief on the Run: each Intake Agent’s output under its name', async () => {
    await run(happyModels().models);

    expect(db.runs.get(RUN_ID)?.brief).toEqual({
      language: { language: 'Czech', englishRestatement: 'How much is two plus two?' },
      session: { summary: 'The user greeted the assistant.' },
      missing: [],
      skipped: [],
    });
  });

  it('passes the Brief to the Output Agent as JSON, with the Orchestrator’s findings and the user’s message', async () => {
    const models = happyModels();

    await run(models.models);

    const [call] = models.chatCalls;
    const [system, human] = call!.messages;
    expect(system?.text).toBe('Output prompt');
    const json = /```json\n([\s\S]*?)\n```/.exec(human?.text ?? '')?.[1];
    expect(JSON.parse(json ?? 'null')).toEqual({
      language: { language: 'Czech', englishRestatement: 'How much is two plus two?' },
      session: { summary: 'The user greeted the assistant.' },
      missing: [],
      skipped: [],
    });
    expect(human?.text).toContain('Kolik je dva plus dva?');
    expect(human?.text).toContain('# Findings\n\nFindings: analyst result | critic result');
  });

  it('gives each Intake Agent its own prompt, the summary the history oldest first', async () => {
    const models = happyModels();

    await run(models.models);

    const summary = models.structuredCalls.find((c) => c.name === 'session')!;
    expect(summary.messages[0]?.text).toBe('Session summary prompt');
    expect(summary.messages[1]?.text).toMatch(/User: Ahoj\n\nAssistant: Ahoj! Jak pomohu\?/);
    const detection = models.structuredCalls.find((c) => c.name === 'language')!;
    expect(detection.messages.map((m) => m.text)).toEqual([
      'Language detection prompt',
      'Kolik je dva plus dva?',
    ]);
  });

  describe('on a Session’s first message', () => {
    const firstMessage = () => {
      db.messages.length = 0;
      db.messages.push({
        id: MESSAGE_ID,
        sessionId: SESSION_ID,
        role: 'user',
        content: 'Kolik je dva plus dva?',
      });
    };

    it('skips the session Agent: no model call, no Step, and the Brief names it skipped', async () => {
      firstMessage();
      const models = happyModels();

      await run(models.models);

      expect(models.structuredCalls.map((c) => c.name)).toEqual(['language']);
      expect(steps().some((step) => step.name === 'session')).toBe(false);
      expect(db.runs.get(RUN_ID)?.brief).toEqual({
        language: { language: 'Czech', englishRestatement: 'How much is two plus two?' },
        session: null,
        missing: [],
        skipped: ['session'],
      });
    });

    it('still ends completed', async () => {
      firstMessage();

      await run(happyModels().models);

      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });
  });

  it('runs Intake on cheaper Models than the Output Agent', async () => {
    const models = happyModels();

    await run(models.models);

    const outputPrice = getModel(models.chatCalls[0]!.config.model!).prices.output;
    for (const call of models.structuredCalls) {
      expect(getModel(call.model).prices.output).toBeLessThan(outputPrice);
    }
  });

  it('records one Model call per model-calling Step, linked to its Run, Step and Agent', async () => {
    await run(happyModels().models);

    expect(ledger.calls).toHaveLength(7);
    for (const step of steps()) {
      expect(ledger.calls).toContainEqual(
        expect.objectContaining({
          idempotencyKey: `${step.id}:1`,
          runId: RUN_ID,
          stepId: step.id,
          agent: step.name,
          // A Step's input and its Model call record the same Parameters: those sent.
          parameters: (step.input as { parameters: unknown }).parameters,
          userId: USER_ID,
          sessionId: SESSION_ID,
          outcome: 'completed',
        }),
      );
    }
  });

  it('runs every Orchestrator turn in a concurrency slot, as every other model call does', async () => {
    const models = happyModels();

    await run(models.models);

    expect(orchestratorTurns(models).map((c) => c.slots)).toSatisfy((slots: number[]) =>
      slots.every((n) => n > 0),
    );
  });

  it('opens a model span for each Orchestrator turn, delegate call and the Output Agent', async () => {
    const models = happyModels();

    await run(models.models);

    const names = spans.spans().map((span) => span.name);
    // Two delegate calls, one Orchestrator turn that delegates and one that hands off, and the Output Agent.
    expect(names.filter((name) => name.startsWith('chat '))).toHaveLength(5);
  });

  it("checkpoints under the Run's id and deletes the checkpoints once the Run ends", async () => {
    const deleted = vi.spyOn(checkpointer, 'deleteThread');

    await run(happyModels().models);

    expect(deleted).toHaveBeenCalledExactlyOnceWith(RUN_ID);
    expect(await checkpointsOf(RUN_ID)).toEqual([]);
  });

  it('writes exactly one info summary line', async () => {
    await run(happyModels().models);

    expect(eventLines(log.lines, 'chat.run.completed')).toMatchObject([
      { level: LEVEL.info, 'nebula.outcome': 'completed', 'nebula.run.id': RUN_ID },
    ]);
  });

  describe('when an Intake Agent fails', () => {
    const partialModels = () =>
      scriptedModels({ language: DETECTED, session: new Error('provider down') }, ANSWER);

    it('still answers, and ends the Run partial', async () => {
      await run(partialModels().models);

      expect(db.created).toHaveLength(1);
      expect(db.runs.get(RUN_ID)?.status).toBe('partial');
      expect(streamed().slice(-2)).toEqual([
        { type: 'run-finished', runId: RUN_ID, status: 'partial' },
        { type: 'end' },
      ]);
    });

    it('leaves a partial Brief naming the missing Agent', async () => {
      await run(partialModels().models);

      expect(db.runs.get(RUN_ID)?.brief).toEqual({
        language: { language: 'Czech', englishRestatement: 'How much is two plus two?' },
        session: null,
        missing: ['session'],
        skipped: [],
      });
    });

    it('records the failed Step with its error and announces it failed', async () => {
      await run(partialModels().models);

      const failed = stepNamed('session');
      expect(failed).toMatchObject({
        status: 'failed',
        error: { success: false, error: 'Internal' },
      });
      expect(stepEvents()).toContainEqual({
        type: 'step-finished',
        stepId: failed.id,
        status: 'failed',
      });
      expect(eventLines(log.lines, 'chat.run.step.failed')).toMatchObject([
        { level: LEVEL.warn, 'nebula.agent.name': 'session' },
      ]);
    });
  });

  describe('when the Output Agent fails', () => {
    const failingOutput = (): RunModels => {
      const { models } = happyModels();
      // Only the Output Agent streams, so only it fails.
      return {
        ...models,
        chat: (config) => (config.streaming ? failingChat('provider down')() : models.chat(config)),
      };
    };

    it('ends the Run failed, with an error, the Run’s status and end on the stream', async () => {
      await run(failingOutput());

      expect(db.runs.get(RUN_ID)?.status).toBe('failed');
      expect(db.created).toEqual([]);
      expect(types().slice(-3)).toEqual(['error', 'run-finished', 'end']);
      expect(streamed().at(-2)).toEqual({
        type: 'run-finished',
        runId: RUN_ID,
        status: 'failed',
        error: streamed().find((e) => e.type === 'error') && {
          success: false,
          error: 'Internal',
          message: expect.any(String),
        },
      });
      expect(stepNamed('output').status).toBe('failed');
    });

    it('keeps a key the provider echoed out of the Step, the stream, the checkpoints and the logs', async () => {
      const projectKey = ['sk', 'proj', 'AbC123xyz987'].join('-');
      const echoing = (): RunModels => {
        const models = happyModels().models;
        return {
          ...models,
          chat: (config) =>
            config.streaming
              ? failingChat(`Incorrect API key provided: sk-openai (also ${projectKey})`)()
              : models.chat(config),
        };
      };
      // A retry is still to come, so the checkpoints stay to be read.
      await run(echoing(), payload, { attempts: 2 }).catch(() => undefined);

      const checkpoints = await checkpointsOf(RUN_ID);
      expect(checkpoints.length).toBeGreaterThan(0);
      const everything = JSON.stringify([stepNamed('output'), streamed(), log.lines, checkpoints]);
      expect(everything).not.toContain('sk-openai');
      expect(everything).not.toContain('AbC123xyz987');
      expect(stepNamed('output').status).toBe('failed');
    });

    it('still records what the finished Steps used, and deletes the checkpoints', async () => {
      await run(failingOutput());

      // Two Intake Steps at 50 tokens, two Orchestrator turns and two delegates at 120.
      expect(db.runs.get(RUN_ID)?.tokensUsed).toBe(2 * 50 + 4 * 120);
      expect(await checkpointsOf(RUN_ID)).toEqual([]);
      expect(eventLines(log.lines, 'chat.run.completed')).toMatchObject([
        { level: LEVEL.error, 'nebula.outcome': 'failed' },
      ]);
    });
  });

  it('starts a re-run Step over its own row with a higher attempt', async () => {
    await run(happyModels().models);
    await run(happyModels().models);

    expect(steps()).toHaveLength(7);
    expect(steps().every((step) => step.attempt === 2)).toBe(true);
    expect(stepEvents().filter((e) => e.type === 'step-started' && e.attempt === 2)).toHaveLength(
      7,
    );
  });

  it('runs on its own Models, whatever the Session’s', async () => {
    const models = happyModels();

    await run(models.models);

    expect(models.chatCalls[0]?.config).toMatchObject({ provider: 'openai', apiKey: 'sk-openai' });
  });

  it("refuses another User's Run with NotFound on the stream, touching nothing", async () => {
    await run(happyModels().models, { ...payload, userId: OTHER_USER_ID });

    expect(streamed()).toEqual([
      expect.objectContaining({ type: 'error', error: 'NotFound' }),
      { type: 'end' },
    ]);
    expect(db.runs.get(RUN_ID)?.status).toBe('queued');
    expect(steps()).toEqual([]);
  });

  it('fails the Run when its user Message is gone', async () => {
    db.messages.splice(2, 1);

    await run(happyModels().models);

    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
    expect(types()).toEqual(['error', 'run-finished', 'end']);
  });

  it('drops a payload that breaks the contract, logging it', async () => {
    await run(happyModels().models, { ...payload, runId: 'not-a-uuid' });

    expect(redis.events.size).toBe(0);
    expect(eventLines(log.lines, 'job.payload.rejected')).toMatchObject([{ level: LEVEL.error }]);
  });

  describe('the Orchestrator', () => {
    it('calls several delegate Agents in one turn, and they run concurrently', async () => {
      const models = happyModels();

      await run(models.models);

      expect(stepsIn('delegate').map((step) => [step.name, step.turn])).toEqual([
        ['analyst', 1],
        ['critic', 1],
      ]);
      expect(models.maxDelegatesInFlight()).toBe(2);
    });

    it('runs no more delegates at once than the per-turn cap', async () => {
      const models = scriptedModels(INTAKE, ANSWER, {
        orchestrator: delegatingOnce([
          ['analyst', 'call_a'],
          ['analyst', 'call_b'],
          ['critic', 'call_c'],
        ]),
      });

      await run(models.models, payload, { limits: { parallelDelegates: 2 } });

      expect(stepsIn('delegate')).toHaveLength(3);
      expect(models.maxDelegatesInFlight()).toBe(2);
    });

    it('feeds the results into the next turn, where it can delegate again', async () => {
      const call = (name: string, id: string, task: string) =>
        ({ name, id, args: { task }, type: 'tool_call' }) as const;
      const reviewing: OrchestratorScript = (messages) => {
        const results = messages.filter(ToolMessage.isInstance);
        if (results.length === 0)
          return orchestratorReply('', [call('analyst', 'call_1', 'Analyse')]);
        if (results.length === 1) {
          return orchestratorReply('', [call('critic', 'call_2', `Review: ${results[0]!.text}`)]);
        }
        return orchestratorReply('Both agreed.');
      };
      const models = scriptedModels(INTAKE, ANSWER, { orchestrator: reviewing });

      await run(models.models);

      const second = orchestratorTurns(models)[1]!.messages;
      expect(second.filter(ToolMessage.isInstance).map((m) => m.text)).toEqual(['analyst result']);
      const critic = models.agentCalls.find((c) => c.agent === 'critic')!;
      expect(critic.messages[1]?.text).toBe('Review: analyst result');
      expect(stepsIn('orchestrator').map((step) => step.turn)).toEqual([1, 2, 3]);
      expect(outputHuman(models)).toContain('# Findings\n\nBoth agreed.');
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });

    it('is given the delegate Agents and askUser as tools, and gives the delegates none', async () => {
      const models = happyModels();

      await run(models.models);

      for (const turn of orchestratorTurns(models)) {
        expect(turn.tools).toEqual(['analyst', 'critic', 'researcher', 'askUser']);
      }
      const delegated = models.agentCalls.filter((c) => c.agent !== 'orchestrator');
      expect(delegated).toHaveLength(2);
      for (const call of delegated) {
        expect(call.tools).toEqual([]);
        expect(call.messages.map((m) => m.type)).toEqual(['system', 'human']);
      }
    });

    it('opens with the Brief and the user’s message, under its own prompt', async () => {
      const models = happyModels();

      await run(models.models);

      const [opening] = orchestratorTurns(models)[0]!.messages;
      expect(opening?.text).toContain('"englishRestatement": "How much is two plus two?"');
      expect(opening?.text).toContain('Kolik je dva plus dva?');
      expect(stepsIn('orchestrator')[0]?.input).toMatchObject({
        model: 'gpt-6.1-terra',
        system: 'Orchestrator prompt',
      });
    });

    it('persists each turn and delegate execution with its turn and parent, a delegate under its tool-call id', async () => {
      await run(happyModels().models);

      const [first, second] = stepsIn('orchestrator');
      expect(first).toMatchObject({ name: 'orchestrator', turn: 1, parentStepId: null });
      expect(first?.output).toMatchObject({
        toolCalls: [
          expect.objectContaining({ id: 'call_analyst_1', name: 'analyst' }),
          expect.objectContaining({ id: 'call_critic_1', name: 'critic' }),
        ],
      });
      expect(second).toMatchObject({
        turn: 2,
        output: { content: expect.stringContaining('Findings') },
      });
      const analyst = stepNamed('analyst');
      expect(analyst).toMatchObject({
        turn: 1,
        parentStepId: first!.id,
        input: {
          toolCallId: 'call_analyst_1',
          task: 'Task for the analyst',
          system: 'Analyst prompt',
        },
        output: { result: 'analyst result' },
        tokens: 120,
      });
      expect(stepEvents()).toContainEqual({
        type: 'step-started',
        stepId: analyst.id,
        attempt: 1,
        phase: 'delegate',
        agent: 'analyst',
        label: 'Analysing',
        turn: 1,
        parentStepId: first!.id,
      });
    });

    it('records each turn and delegate as a Model call with its usage, and adds them to the Run', async () => {
      await run(happyModels().models);

      const analyst = stepNamed('analyst');
      expect(ledger.calls).toContainEqual(
        expect.objectContaining({
          stepId: analyst.id,
          agent: 'analyst',
          model: 'gpt-6.1-terra',
          inputTokens: 100,
          outputTokens: 20,
          outcome: 'completed',
        }),
      );
      expect(db.runs.get(RUN_ID)?.tokensUsed).toBe(2 * 50 + 4 * 120 + stepNamed('output').tokens!);
    });

    it('hands off at the turn cap, and the Run ends partial with its answer written', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { orchestrator: neverHandingOff });

      await run(models.models, payload, { limits: { turnCap: 2 } });

      expect(stepsIn('orchestrator')).toHaveLength(2);
      expect(stepsIn('delegate')).toHaveLength(2);
      expect(outputHuman(models)).toContain('because it ran out of turns');
      expect(outputHuman(models)).toContain('## From the analyst Agent\n\nanalyst result');
      expect(db.created).toHaveLength(1);
      expect(db.runs.get(RUN_ID)?.status).toBe('partial');
      expect(streamed().slice(-2)).toEqual([
        { type: 'run-finished', runId: RUN_ID, status: 'partial' },
        { type: 'end' },
      ]);
    });

    it('hands off once the Run budget nears its threshold, launching no more delegates, and ends partial', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { orchestrator: neverHandingOff });

      // Intake uses 100 and the first turn 120, past 85% of 200: its delegate is refused.
      await run(models.models, payload, { limits: { tokenBudget: 200 } });

      expect(stepsIn('orchestrator')).toHaveLength(1);
      expect(stepsIn('delegate')).toEqual([]);
      expect(outputHuman(models)).toContain('because the Run budget was nearly spent');
      expect(db.created).toHaveLength(1);
      expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'partial', tokenBudget: 200 });
    });

    it('returns a failing delegate’s error to the Orchestrator as a tool result, carries on, and ends partial', async () => {
      const models = scriptedModels(INTAKE, ANSWER, {
        delegates: { critic: { reply: new Error('provider down') } },
      });

      await run(models.models);

      expect(stepNamed('critic')).toMatchObject({ status: 'failed', error: { error: 'Internal' } });
      const results = orchestratorTurns(models)[1]!.messages.filter(ToolMessage.isInstance);
      expect(results.map((m) => [m.status, m.text])).toEqual([
        ['success', 'analyst result'],
        ['error', 'The critic Agent failed and returned no result.'],
      ]);
      expect(ledger.calls).toContainEqual(
        expect.objectContaining({ agent: 'critic', outcome: 'failed' }),
      );
      expect(eventLines(log.lines, 'chat.run.step.failed')).toMatchObject([
        { level: LEVEL.warn, 'nebula.agent.name': 'critic' },
      ]);
      expect(db.created).toHaveLength(1);
      expect(db.runs.get(RUN_ID)?.status).toBe('partial');
    });

    it('times a slow delegate out into an error tool result', async () => {
      const models = scriptedModels(INTAKE, ANSWER, {
        delegates: { analyst: { reply: 'too late', delayMs: 1_000 } },
      });

      await run(models.models, payload, { limits: { delegateTimeoutMs: 20 } });

      expect(stepNamed('analyst').status).toBe('failed');
      const results = orchestratorTurns(models)[1]!.messages.filter(ToolMessage.isInstance);
      expect(results[0]?.text).toBe('The analyst Agent timed out and returned no result.');
      expect(db.created).toHaveLength(1);
      expect(db.runs.get(RUN_ID)?.status).toBe('partial');
    });
  });

  describe('a delegate with web tools', () => {
    const toolCall = (name: string, id: string, args: Record<string, unknown>) => ({
      name,
      id,
      args,
      type: 'tool_call' as const,
    });
    const resultsIn = (messages: BaseMessage[]) => messages.filter(ToolMessage.isInstance);
    // Calls `next` until it has a tool result, then answers with what the results said.
    const callingOnce =
      (name: string, args: Record<string, unknown>): DelegateTurn =>
      (messages) => {
        const results = resultsIn(messages);
        if (results.length === 0) {
          return new AIMessage({ content: '', tool_calls: [toolCall(name, 'call_tool_1', args)] });
        }
        return new AIMessage(`Found: ${results.map((m) => m.text).join(' | ')}`);
      };
    const researching = (reply: DelegateTurn) =>
      scriptedModels(INTAKE, ANSWER, {
        orchestrator: delegatingOnce([['researcher', 'call_researcher_1']]),
        delegates: { researcher: { reply } },
      });
    const researcherCalls = (models: ReturnType<typeof scriptedModels>) =>
      models.agentCalls.filter((c) => c.agent === 'researcher');

    it('is granted web_search and web_fetch, which the Orchestrator is not', async () => {
      const models = researching(callingOnce('web_search', { query: 'koruna rate' }));

      await run(models.models);

      for (const call of researcherCalls(models)) {
        expect(call.tools).toEqual(['web_search', 'web_fetch']);
      }
      for (const turn of orchestratorTurns(models)) {
        expect(turn.tools).not.toContain('web_search');
        expect(turn.tools).not.toContain('web_fetch');
      }
    });

    it('searches in its own loop, and the results reach the Orchestrator through its answer', async () => {
      const models = researching(callingOnce('web_search', { query: 'koruna rate' }));

      await run(models.models);

      expect(searches).toEqual(['koruna rate']);
      expect(researcherCalls(models)).toHaveLength(2);
      const [result] = orchestratorTurns(models)[1]!.messages.filter(ToolMessage.isInstance);
      expect(result?.status).toBe('success');
      expect(result?.text).toContain('Found: ');
      expect(result?.text).toContain('https://example.com/czk');
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });

    it('persists the tool call as a tool Step under its delegate’s Step, with its input and output', async () => {
      await run(researching(callingOnce('web_search', { query: 'koruna rate' })).models);

      const researcherStepId = stepNamed('researcher').id;
      const search = stepNamed('web_search');
      expect(search).toMatchObject({
        phase: 'tool',
        turn: 1,
        parentStepId: researcherStepId,
        input: { query: 'koruna rate' },
        output: { result: expect.stringContaining('The koruna traded at 24.3 per euro.') },
        status: 'completed',
        tokens: null,
      });
      expect(stepEvents()).toContainEqual({
        type: 'step-started',
        stepId: search.id,
        attempt: 1,
        phase: 'tool',
        agent: 'web_search',
        label: 'Searching the web',
        turn: 1,
        parentStepId: researcherStepId,
      });
      expect(stepEvents()).toContainEqual({
        type: 'step-finished',
        stepId: search.id,
        status: 'completed',
      });
    });

    it('records its loop’s model calls as the delegate Step’s one Model call, and adds them to the Run', async () => {
      await run(researching(callingOnce('web_search', { query: 'koruna rate' })).models);

      expect(stepNamed('researcher').tokens).toBe(2 * 120);
      expect(ledger.calls.filter((c) => c.agent === 'researcher')).toEqual([
        expect.objectContaining({ inputTokens: 200, outputTokens: 40, outcome: 'completed' }),
      ]);
    });

    it('gets a blocked fetch back as a typed error result, records the tool Step failed, and the Run still completes', async () => {
      const models = researching(callingOnce('web_fetch', { url: 'file:///etc/passwd' }));

      await run(models.models);

      expect(stepNamed('web_fetch')).toMatchObject({ phase: 'tool', status: 'failed' });
      const [blocked] = resultsIn(researcherCalls(models)[1]!.messages);
      expect(blocked?.status).toBe('error');
      expect(JSON.parse(blocked!.text)).toMatchObject({ error: 'blocked-url' });
      expect(stepNamed('researcher').status).toBe('completed');
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });

    it('stops calling tools at the per-delegate cap and answers with what it has', async () => {
      // Searches on every reply it may, answering only once it is offered no tools.
      const neverDone: DelegateTurn = (messages, tools) => {
        const results = resultsIn(messages);
        if (tools.length === 0) return new AIMessage(`Answer from ${results.length} searches`);
        const n = results.length + 1;
        return new AIMessage({
          content: '',
          tool_calls: [toolCall('web_search', `call_search_${n}`, { query: `query ${n}` })],
        });
      };
      const models = researching(neverDone);

      await run(models.models, payload, { limits: { delegateToolCallCap: 2 } });

      expect(searches).toEqual(['query 1', 'query 2']);
      expect(stepsIn('tool')).toHaveLength(2);
      const [result] = orchestratorTurns(models)[1]!.messages.filter(ToolMessage.isInstance);
      expect(result?.text).toBe('Answer from 2 searches');
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });
    it('fails the delegate, not the tool, when a tool Step cannot be recorded', async () => {
      const failingTools: StepStore = {
        ...stepRows.store,
        start: async (step) => {
          if (step.phase === 'tool') throw new Error('database down');
          return stepRows.store.start(step);
        },
      };

      const models = researching(callingOnce('web_search', { query: 'koruna rate' }));
      await run(models.models, payload, { steps: failingTools });

      expect(researcherCalls(models)).toHaveLength(1);
      expect(stepNamed('researcher').status).toBe('failed');
      expect(db.runs.get(RUN_ID)?.status).toBe('partial');
    });

    it('refuses the calls in one reply that would pass the cap, as error results', async () => {
      const greedy: DelegateTurn = (messages, tools) => {
        const results = resultsIn(messages);
        if (results.length > 0 || tools.length === 0) {
          return new AIMessage(results.map((m) => `${m.status}: ${m.text}`).join(' | '));
        }
        return new AIMessage({
          content: '',
          tool_calls: [1, 2, 3].map((n) =>
            toolCall('web_search', `call_search_${n}`, { query: `query ${n}` }),
          ),
        });
      };
      const models = researching(greedy);

      await run(models.models, payload, { limits: { delegateToolCallCap: 2 } });

      expect(searches).toEqual(['query 1', 'query 2']);
      expect(stepsIn('tool')).toHaveLength(2);
      const refused = resultsIn(researcherCalls(models)[1]!.messages).filter(
        (m) => m.status === 'error',
      );
      expect(refused.map((m) => m.tool_call_id)).toEqual(['call_search_3']);
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });
  });

  describe('when its User stops it', () => {
    // A stream that raises the cancel flag once `when` sees the event, as the server would on a stop.
    const stoppingStream = (when: (event: ReplyStreamEvent) => boolean) => ({
      ...redis.stream,
      append: async (streamId: string, event: ReplyStreamEvent) => {
        if (when(event)) redis.cancelled.add(STREAM_ID);
        await redis.stream.append(streamId, event);
      },
    });

    it('stops between Orchestrator turns, keeping the finished Steps, and ends cancelled', async () => {
      const models = happyModels();

      await run(models.models, payload, {
        stream: stoppingStream((e) => e.type === 'step-started' && e.phase === 'delegate'),
      });

      expect(orchestratorTurns(models)).toHaveLength(1);
      expect(steps().map((step) => [step.phase, step.status])).toEqual([
        ['intake', 'completed'],
        ['intake', 'completed'],
        ['orchestrator', 'completed'],
        ['delegate', 'completed'],
        ['delegate', 'completed'],
      ]);
      expect(db.runs.get(RUN_ID)).toMatchObject({
        status: 'cancelled',
        tokensUsed: 2 * 50 + 3 * 120,
      });
      expect(db.created).toEqual([]);
      expect(streamed().slice(-2)).toEqual([
        { type: 'run-finished', runId: RUN_ID, status: 'cancelled' },
        { type: 'end', reason: 'cancelled' },
      ]);
      expect(await checkpointsOf(RUN_ID)).toEqual([]);
      expect(eventLines(log.lines, 'chat.run.completed')).toMatchObject([
        { level: LEVEL.info, 'nebula.outcome': 'cancelled' },
      ]);
    });

    it('aborts the Output Agent mid-stream and keeps the answer so far', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { outputSleepMs: 50 });

      await run(models.models, payload, {
        stream: stoppingStream((e) => e.type === 'token'),
        cancelPollMs: 5,
      });

      const kept = db.created[0]?.content ?? '';
      expect(kept.length).toBeGreaterThan(0);
      expect(kept.length).toBeLessThan(ANSWER.join('').length);
      expect(ANSWER.join('').startsWith(kept)).toBe(true);
      expect(db.runs.get(RUN_ID)?.status).toBe('cancelled');
      expect(stepNamed('output')).toMatchObject({ status: 'failed', tokens: expect.any(Number) });
      // The stopped Output Step's tokens count too.
      expect(db.runs.get(RUN_ID)?.tokensUsed).toBe(2 * 50 + 4 * 120 + stepNamed('output').tokens!);
      expect(ledger.calls).toContainEqual(
        expect.objectContaining({ agent: 'output', outcome: 'cancelled' }),
      );
      expect(streamed().at(-1)).toEqual({ type: 'end', reason: 'cancelled' });
    });

    it('ends the stream with an error when a stopped Run cannot be finished', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { outputSleepMs: 50 });
      const runs = {
        ...db.store,
        finishRun: async (...args: Parameters<RunStore['finishRun']>) => {
          if (args[1].status === 'cancelled') throw new Error('postgres down');
          return db.store.finishRun(...args);
        },
      };

      await run(models.models, payload, {
        runs,
        stream: stoppingStream((e) => e.type === 'token'),
        cancelPollMs: 5,
      });

      expect(types()).toContain('error');
      expect(streamed().at(-1)).toEqual({ type: 'end' });
    });
  });

  it('fails a Run that outlives its timeout', async () => {
    const models = scriptedModels(INTAKE, ANSWER, {
      delegates: { analyst: { reply: 'slow', delayMs: 1_000 } },
    });

    await run(models.models, payload, { runTimeoutMs: 30 });

    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
    expect(types().slice(-3)).toEqual(['error', 'run-finished', 'end']);
  });

  describe('when BullMQ retries the job', () => {
    // A failure the Orchestrator cannot work around, as a lost database connection is: not the delegate's own.
    const finishFailingOnce = (stepName: string): StepStore => {
      let failed = false;
      return {
        ...stepRows.store,
        finish: async (stepId, result) => {
          const step = stepRows.steps.get(stepId);
          if (!failed && step?.name === stepName && result.status === 'completed') {
            failed = true;
            throw new Error('connection lost');
          }
          return stepRows.store.finish(stepId, result);
        },
      };
    };

    // The critic is done before the analyst's Step fails: a task still in flight is cancelled with it.
    const critic_first = {
      critic: { reply: 'critic result', delayMs: 1 },
      analyst: { reply: 'analyst result', delayMs: 60 },
    };

    it('resumes from the checkpoint, re-running only the delegate that was in flight, at attempt 2', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { delegates: critic_first });
      const flaky = finishFailingOnce('analyst');

      await expect(run(models.models, payload, { steps: flaky, attempts: 3 })).rejects.toThrow(
        'connection lost',
      );
      expect(db.runs.get(RUN_ID)?.status).toBe('running');
      expect(types()).not.toContain('end');
      expect(await checkpointsOf(RUN_ID)).not.toHaveLength(0);

      await run(models.models, payload, { steps: flaky, attempts: 3, attemptsMade: 1 });

      expect(models.structuredCalls).toHaveLength(2);
      const callsBy = (agent: string) => models.agentCalls.filter((c) => c.agent === agent);
      expect(callsBy('critic')).toHaveLength(1);
      expect(callsBy('analyst')).toHaveLength(2);
      expect(callsBy('orchestrator')).toHaveLength(2);
      expect(stepNamed('analyst').attempt).toBe(2);
      expect(stepNamed('critic').attempt).toBe(1);
      expect(stepNamed('session').attempt).toBe(1);
      expect(stepEvents()).toContainEqual(
        expect.objectContaining({
          type: 'step-started',
          stepId: stepNamed('analyst').id,
          attempt: 2,
        }),
      );
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
      expect(db.created).toHaveLength(1);
      expect(streamed().at(-1)).toEqual({ type: 'end' });
      expect(await checkpointsOf(RUN_ID)).toHaveLength(0);
    });

    it('keeps the Run’s token total and turn numbering as if it had never stopped', async () => {
      const uninterrupted = scriptedModels(INTAKE, ANSWER, { delegates: critic_first });
      await run(uninterrupted.models);
      const expected = db.runs.get(RUN_ID)!.tokensUsed;
      const turns = stepsIn('orchestrator').map((step) => step.turn);
      reset();

      const models = scriptedModels(INTAKE, ANSWER, { delegates: critic_first });
      const flaky = finishFailingOnce('analyst');
      await run(models.models, payload, { steps: flaky, attempts: 3 }).catch(() => undefined);
      await run(models.models, payload, { steps: flaky, attempts: 3, attemptsMade: 1 });

      expect(db.runs.get(RUN_ID)?.tokensUsed).toBe(expected);
      expect(stepsIn('orchestrator').map((step) => step.turn)).toEqual(turns);
    });

    it('records the re-run’s Model call too: it was billed', async () => {
      const models = scriptedModels(INTAKE, ANSWER, { delegates: critic_first });
      const flaky = finishFailingOnce('analyst');
      await run(models.models, payload, { steps: flaky, attempts: 3 }).catch(() => undefined);
      await run(models.models, payload, { steps: flaky, attempts: 3, attemptsMade: 1 });

      expect(ledger.calls.filter((c) => c.agent === 'analyst')).toHaveLength(2);
    });

    it('does not start a Run over when its thread finished but the Run was never closed', async () => {
      const models = scriptedModels(INTAKE, ANSWER);
      const runs: RunStore = {
        ...db.store,
        finishRun: async () => {
          throw new Error('connection lost');
        },
      };
      await expect(run(models.models, payload, { runs, attempts: 3 })).rejects.toThrow(
        'connection lost',
      );
      const callsBefore = models.structuredCalls.length + models.agentCalls.length;

      await run(models.models, payload, { attempts: 3, attemptsMade: 1 });

      expect(models.structuredCalls.length + models.agentCalls.length).toBe(callsBefore);
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
      expect(db.runs.get(RUN_ID)?.tokensUsed).toBeGreaterThan(0);
      expect(db.created).toHaveLength(1);
    });

    describe('when the Orchestrator keeps failing', () => {
      const broken = () =>
        scriptedModels(INTAKE, ANSWER, {
          orchestrator: () => {
            throw new Error('provider down');
          },
        });

      it('leaves the Run and its stream open until the last try', async () => {
        const models = broken();

        await expect(run(models.models, payload, { attempts: 3 })).rejects.toThrow('provider down');
        await expect(run(models.models, payload, { attempts: 3, attemptsMade: 1 })).rejects.toThrow(
          'provider down',
        );

        expect(db.runs.get(RUN_ID)?.status).toBe('running');
        expect(types()).not.toContain('error');
        expect(types()).not.toContain('end');
        expect(await checkpointsOf(RUN_ID)).not.toHaveLength(0);
      });

      it('ends the Run failed on the last try, with a typed error, its checkpoints deleted', async () => {
        const models = broken();
        await run(models.models, payload, { attempts: 3 }).catch(() => undefined);

        await run(models.models, payload, { attempts: 3, attemptsMade: 2 });

        expect(db.runs.get(RUN_ID)?.status).toBe('failed');
        expect(types().slice(-3)).toEqual(['error', 'run-finished', 'end']);
        expect(streamed().at(-2)).toEqual({
          type: 'run-finished',
          runId: RUN_ID,
          status: 'failed',
          error: { success: false, error: 'Internal', message: expect.any(String) },
        });
        expect(db.created).toHaveLength(0);
        expect(await checkpointsOf(RUN_ID)).toHaveLength(0);
      });
    });
  });
});

// An Orchestrator that asks once, then hands off with the user's reply as its findings.
const askingOnce =
  (
    ask: (id: string) => AIMessage = (id) => askCall(id, 'Which two plans do you mean?'),
  ): OrchestratorScript =>
  (messages) => {
    const results = messages.filter(ToolMessage.isInstance);
    if (results.length === 0) return ask('call_ask_1');
    return orchestratorReply(`Findings: ${results.map((m) => m.text).join(' | ')}`);
  };

const askCall = (id: string, question: string): AIMessage =>
  orchestratorReply('', [{ name: 'askUser', id, args: { question }, type: 'tool_call' }]);

describe('a Clarifying question', () => {
  const askingModels = (orchestrator: OrchestratorScript = askingOnce()) =>
    scriptedModels(INTAKE, ANSWER, { orchestrator });
  const questionId = () => db.created.find((m) => m.content === 'Which two plans do you mean?')?.id;
  const RESUME_STREAM = '77777777-7777-4777-8777-777777777777';
  const resumeJob = (answerMessageId: string | null) => ({
    ...payload,
    streamId: RESUME_STREAM,
    resume: { answerMessageId },
  });

  it('pauses the Run: the question is a Message linked to it, the stream says so and ends, one timeout is scheduled', async () => {
    await run(askingModels().models);

    expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'waiting' });
    expect(db.created).toEqual([
      {
        id: expect.any(String),
        sessionId: SESSION_ID,
        runId: RUN_ID,
        content: 'Which two plans do you mean?',
        tokenCount: 0,
      },
    ]);
    expect(streamed().slice(-2)).toEqual([
      {
        type: 'run-waiting',
        runId: RUN_ID,
        questionMessageId: questionId(),
        question: 'Which two plans do you mean?',
      },
      { type: 'end' },
    ]);
    expect(types()).not.toContain('run-finished');
    expect(scheduledTimeouts).toEqual([{ runId: RUN_ID, questionMessageId: questionId() }]);
    expect(await checkpointsOf(RUN_ID)).not.toHaveLength(0);
    expect(eventLines(log.lines, 'chat.run.waiting')).toMatchObject([
      { 'nebula.duration_ms': expect.any(Number) },
    ]);
  });

  it('tells the owner’s tabs once the Run waits', async () => {
    let statusWhenTold: string | undefined;
    const { publish } = live.pubsub;
    live.pubsub.publish = async (channel, message) => {
      statusWhenTold = db.runs.get(RUN_ID)?.status;
      return publish(channel, message);
    };

    await run(askingModels().models);

    expect(live.published).toEqual([
      { channel: liveChannel(USER_ID), event: { type: 'reply.changed', sessionId: SESSION_ID } },
    ]);
    expect(statusWhenTold).toBe('waiting');
  });

  it('resumes with the answer without repeating earlier Steps or the asking turn, and ends completed', async () => {
    const first = askingModels();
    await run(first.models);
    const stepsBefore = steps().length;
    db.messages.push({
      id: ANSWER_ID,
      sessionId: SESSION_ID,
      role: 'user',
      content: 'Plans A and B',
    });
    const second = askingModels();

    await run(second.models, resumeJob(ANSWER_ID));

    expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'completed' });
    expect(second.structuredCalls).toHaveLength(0);
    // Only the turn that follows the answer is a new model call.
    expect(orchestratorTurns(second)).toHaveLength(1);
    expect(orchestratorTurns(second)[0]?.messages.at(-1)?.text).toContain(
      'The user answered: Plans A and B',
    );
    expect(steps().length).toBeGreaterThan(stepsBefore);
    expect(db.created.at(-1)).toMatchObject({
      id: '77777777-7777-4777-8777-777777777777',
      content: 'Dva plus dva jsou čtyři.',
    });
    expect(await checkpointsOf(RUN_ID)).toHaveLength(0);
  });

  describe('asked again', () => {
    const SECOND_STREAM = '99999999-9999-4999-8999-999999999999';
    const SECOND_ANSWER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const answer = (id: string, content: string) =>
      db.messages.push({ id, sessionId: SESSION_ID, role: 'user', content });
    const waitingOn = (streamId: string) =>
      (redis.events.get(streamId) ?? []).filter((e) => e.type === 'run-waiting');
    const lastTurnInput = (models: ReturnType<typeof scriptedModels>) =>
      orchestratorTurns(models).at(-1)?.messages.at(-1)?.text ?? '';
    const lastTurnResults = (models: ReturnType<typeof scriptedModels>) =>
      (orchestratorTurns(models).at(-1)?.messages ?? [])
        .filter(ToolMessage.isInstance)
        .map((m) => m.text);
    const nextQuestion = (asked: number) =>
      askCall(`call_ask_${asked + 1}`, `Question ${asked + 1}?`);

    // Asks one question per turn until it holds `count` answers, then hands off.
    const asking =
      (count: number): OrchestratorScript =>
      (messages) => {
        const results = messages.filter(ToolMessage.isInstance);
        if (
          results.length < count &&
          results.every((r) => r.text.startsWith('The user answered'))
        ) {
          return nextQuestion(results.length);
        }
        return orchestratorReply(`Findings: ${results.map((m) => m.text).join(' | ')}`);
      };

    it('pauses once per question, each with its own Message, event and timeout, and ends completed', async () => {
      await run(askingModels(asking(2)).models);
      answer(ANSWER_ID, 'First answer');
      await run(askingModels(asking(2)).models, resumeJob(ANSWER_ID));

      expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'waiting' });
      answer(SECOND_ANSWER_ID, 'Second answer');
      const last = askingModels(asking(2));
      await run(last.models, { ...resumeJob(SECOND_ANSWER_ID), streamId: SECOND_STREAM });

      const questions = db.created.filter((m) => m.content.startsWith('Question'));
      expect(questions.map((m) => m.content)).toEqual(['Question 1?', 'Question 2?']);
      expect(new Set(questions.map((m) => m.id)).size).toBe(2);
      const waits = [...waitingOn(STREAM_ID), ...waitingOn(RESUME_STREAM)];
      expect(waits.map((e) => e.type === 'run-waiting' && e.questionMessageId)).toEqual(
        questions.map((m) => m.id),
      );
      expect(scheduledTimeouts.map((t) => t.questionMessageId)).toEqual(questions.map((m) => m.id));
      expect(lastTurnInput(last)).toContain('The user answered: Second answer');
      expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'completed' });
    });

    it('runs only the first of two askUser calls in one turn, refusing the other', async () => {
      const asksTwoAtOnce: OrchestratorScript = (messages) =>
        messages.some(ToolMessage.isInstance)
          ? orchestratorReply('Findings: done')
          : orchestratorReply('', [
              {
                name: 'askUser',
                id: 'call_ask_1',
                args: { question: 'Which plans?' },
                type: 'tool_call',
              },
              {
                name: 'askUser',
                id: 'call_ask_2',
                args: { question: 'Which year?' },
                type: 'tool_call',
              },
            ]);
      await run(askingModels(asksTwoAtOnce).models);

      expect(db.created.map((m) => m.content)).toEqual(['Which plans?']);
      expect(waitingOn(STREAM_ID)).toHaveLength(1);

      answer(ANSWER_ID, 'A and B');
      const second = askingModels(asksTwoAtOnce);
      await run(second.models, resumeJob(ANSWER_ID));

      const results = lastTurnResults(second);
      expect(results).toEqual([
        'The user answered: A and B',
        expect.stringContaining('one question at a time'),
      ]);
    });

    it('carries on after an unanswered question, refusing every later one, and ends partial', async () => {
      const keepsAsking: OrchestratorScript = (messages) => {
        const results = messages.filter(ToolMessage.isInstance);
        if (results.length < 3) {
          return nextQuestion(results.length);
        }
        return orchestratorReply('Findings: done');
      };
      await run(askingModels(keepsAsking).models);
      const second = askingModels(keepsAsking);

      await run(second.models, resumeJob(null));

      expect(db.created.filter((m) => m.content.startsWith('Question'))).toHaveLength(1);
      expect(lastTurnResults(second)).toEqual([
        expect.stringContaining('The user is not answering'),
        expect.stringContaining('Not run: the user is not answering'),
        expect.stringContaining('Not run: the user is not answering'),
      ]);
      expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'partial' });
    });

    it('still ends at the turn cap with an answer when it keeps asking', async () => {
      const limits = { turnCap: 2 };
      await run(askingModels(asking(5)).models, payload, { limits });
      answer(ANSWER_ID, 'First answer');
      await run(askingModels(asking(5)).models, resumeJob(ANSWER_ID), { limits });
      answer(SECOND_ANSWER_ID, 'Second answer');
      const last = askingModels(asking(5));

      await run(
        last.models,
        { ...resumeJob(SECOND_ANSWER_ID), streamId: SECOND_STREAM },
        { limits },
      );

      expect(orchestratorTurns(last)).toHaveLength(0);
      expect(outputHuman(last)).toContain('because it ran out of turns');
      expect(db.created.at(-1)).toMatchObject({ content: 'Dva plus dva jsou čtyři.' });
      expect(db.runs.get(RUN_ID)).toMatchObject({ status: 'partial' });
    });
  });

  it('keeps asking out of the delegates’ toolset', async () => {
    const models = askingModels(delegatingOnce());
    await run(models.models);

    expect(
      models.agentCalls.filter((c) => c.agent !== 'orchestrator').flatMap((c) => c.tools),
    ).not.toContain('askUser');
    expect(orchestratorTurns(models)[0]?.tools).toContain('askUser');
  });
});

describe('a Run on an Own key', () => {
  const REF = '77777777-7777-4777-8777-777777777777';
  const OWN = 'sk-own-sentinel-2222';
  const pair = generateKeyPair();
  let own: ReturnType<typeof memoryOwnKeys>;
  let keysUsed: string[];

  const store = (key = OWN, status: 'valid' | 'pending' = 'valid') =>
    own.add(REF, {
      userId: USER_ID,
      provider: 'openai',
      ciphertext: encryptOwnKey(pair.publicKey, key),
      status,
    });
  const resolver = () =>
    createKeyResolver(
      { openai: 'sk-openai' },
      { store: own.store, crypto: cryptoFor({ 1: pair }) },
    );
  const withRef = { ...payload, keyRefs: { openai: REF } };
  const runOnOwnKey = (
    models: RunModels,
    options: Parameters<typeof run>[2] = {},
    data: unknown = withRef,
  ) => run(models, data, { keys: resolver(), ...options });
  // Every Model call's key, whichever Agent made it.
  const recording = (models: RunModels): RunModels => ({
    structured: async (request) => {
      keysUsed.push(request.apiKey);
      return models.structured(request);
    },
    chat: (config) => {
      keysUsed.push(config.apiKey);
      return models.chat(config);
    },
  });
  const rejecting = (status: number): Error =>
    Object.assign(new Error(`rejected ${OWN} with ${status}`), { status });
  const failingOutputWith = (error: Error, models = happyModels().models): RunModels => ({
    ...models,
    chat: (config) => {
      if (!config.streaming) return models.chat(config);
      const model = failingChat('unused')();
      model.stream = async () => {
        throw error;
      };
      return model;
    },
  });
  const finished = () =>
    streamed().find((e) => e.type === 'run-finished') as
      Extract<ReplyStreamEvent, { type: 'run-finished' }> | undefined;

  beforeEach(() => {
    own = memoryOwnKeys();
    keysUsed = [];
    reset();
  });

  it('runs every Model call of every Agent on the stored key', async () => {
    store();

    await runOnOwnKey(recording(happyModels().models));

    expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    // Two Intake Agents, the Orchestrator, two delegates and the Output Agent.
    expect(keysUsed).toHaveLength(6);
    expect(new Set(keysUsed)).toEqual(new Set([OWN]));
  });

  it('runs on the Operator key when the payload carries no reference', async () => {
    store();

    await runOnOwnKey(recording(happyModels().models), {}, payload);

    expect(new Set(keysUsed)).toEqual(new Set(['sk-openai']));
  });

  it('flags every Model call in the ledger as made on an Own key', async () => {
    store();

    await runOnOwnKey(happyModels().models);

    expect(ledger.calls.length).toBeGreaterThan(0);
    expect(ledger.calls.every((call) => call.ownKey === true)).toBe(true);
  });

  it('fails the Run with the typed error, never the Operator key, when the key is gone', async () => {
    const models = recording(happyModels().models);

    await runOnOwnKey(models);

    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
    expect(finished()?.error).toMatchObject({ error: 'InvalidOwnKey' });
    expect(keysUsed).toEqual([]);
    expect(db.created).toEqual([]);
  });

  it('marks the key invalid and ends the Run on an authentication failure of the Output Agent', async () => {
    store();

    await runOnOwnKey(failingOutputWith(rejecting(401)));

    expect(own.rows.get(REF)?.status).toBe('invalid');
    expect(finished()?.error).toMatchObject({ error: 'InvalidOwnKey' });
    expect(stepNamed('output').error).toMatchObject({ error: 'InvalidOwnKey' });
  });

  it('leaves the key valid when the provider rate limits it, and still ends the Run', async () => {
    store();

    await runOnOwnKey(failingOutputWith(rejecting(429)));

    expect(own.rows.get(REF)?.status).toBe('valid');
    expect(finished()?.error).toMatchObject({ error: 'TooManyRequests' });
  });

  it('ends the Run when a delegate’s key is rejected, rather than the Orchestrator working around it', async () => {
    store();
    const { models } = scriptedModels(INTAKE, ANSWER, {
      delegates: { analyst: { reply: rejecting(401) } },
    });

    await runOnOwnKey(models);

    expect(own.rows.get(REF)?.status).toBe('invalid');
    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
    expect(finished()?.error).toMatchObject({ error: 'InvalidOwnKey' });
  });

  it('ends the Run when a delegate fails with an Own key error that reaches it unconverted', async () => {
    const { models } = scriptedModels(INTAKE, ANSWER, {
      delegates: { analyst: { reply: new TooManyRequestsError('Out of quota.') } },
    });

    await run(models, payload);

    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
    expect(finished()?.error).toMatchObject({ error: 'TooManyRequests' });
  });

  it('ends the Run when an Intake Agent’s key is rejected, rather than going on without its part of the Brief', async () => {
    store();
    const { models } = scriptedModels({ language: rejecting(401), session: SUMMARISED }, ANSWER);

    await runOnOwnKey(models);

    expect(own.rows.get(REF)?.status).toBe('invalid');
    expect(db.runs.get(RUN_ID)?.status).toBe('failed');
  });

  describe('across a retry', () => {
    // The first try fails at the Output Agent with tries left, leaving its checkpoints.
    const firstTry = async () => {
      store();
      await runOnOwnKey(failingOutputWith(new Error('provider down')), { attempts: 2 }).catch(
        () => undefined,
      );
      keysUsed = [];
    };

    it('uses a key replaced under the same reference', async () => {
      await firstTry();
      store('sk-replacement');

      await runOnOwnKey(recording(happyModels().models), { attemptsMade: 1, attempts: 2 });

      expect(keysUsed).toEqual(['sk-replacement']);
      expect(db.runs.get(RUN_ID)?.status).toBe('completed');
    });

    it('fails the Run, rather than switching to the Operator key, when the key was removed', async () => {
      await firstTry();
      own.rows.delete(REF);

      await runOnOwnKey(recording(happyModels().models), { attemptsMade: 1, attempts: 2 });

      expect(keysUsed).toEqual([]);
      expect(db.runs.get(RUN_ID)?.status).toBe('failed');
      expect(finished()?.error).toMatchObject({ error: 'InvalidOwnKey' });
    });
  });

  it('never lets the key reach a Step, the stream, a checkpoint, a prompt, a message or a log line', async () => {
    store();
    const models = happyModels();
    await runOnOwnKey(failingOutputWith(rejecting(401), models.models), { attempts: 2 }).catch(
      () => undefined,
    );
    store();
    reset();
    store();
    const checkpointed = scriptedModels(INTAKE, ANSWER);
    await runOnOwnKey(failingOutputWith(new Error(`down ${OWN}`), checkpointed.models), {
      attempts: 2,
    }).catch(() => undefined);

    const surfaces = [
      steps(),
      streamed(),
      log.lines,
      await checkpointsOf(RUN_ID),
      db.created,
      checkpointed.structuredCalls,
      checkpointed.agentCalls,
      checkpointed.chatCalls.map((c) => c.messages),
    ];
    for (const surface of surfaces) expect(JSON.stringify(surface)).not.toContain(OWN);
  });
});

describe('a Run in a Mock Session', () => {
  it.each([
    ['admin', true, 'Forbidden'],
    ['only', false, 'Forbidden'],
    ['off', true, 'Conflict'],
  ] as const)('fails without calling a model, with MOCK_MODE %s', async (mockMode, mock, error) => {
    Object.assign(db.runs.get(RUN_ID)!, { mock });
    const models = happyModels();

    await run(models.models, payload, { mockMode, attempts: 3 });

    expect(models.chatCalls).toEqual([]);
    expect(models.agentCalls).toEqual([]);
    expect(steps()).toEqual([]);
    expect(streamed()).toMatchObject([
      { type: 'error', error },
      { type: 'run-finished', status: 'failed' },
      { type: 'end' },
    ]);
  });
});
