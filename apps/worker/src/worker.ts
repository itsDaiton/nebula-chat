import {
  componentLogger,
  createShutdown,
  initTelemetry,
  listenForLogLevelChanges,
  logEvent,
  shutdownTelemetry,
} from '@nebula-chat/otel';
import { env, ownKeyConfig } from '@worker/env';
import { INSTANCE_ID, logger, SERVICE_NAME } from '@worker/logger';

initTelemetry(SERVICE_NAME, { logger, diagLevel: env.OTEL_LOG_LEVEL });

import { createServer } from 'node:http';
import { Queue, Worker } from 'bullmq';
import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
  DIRECT_REPLY_QUEUE,
  OWN_KEY_REWRAP_QUEUE,
  OWN_KEY_VALIDATION_QUEUE,
  PENDING_DELETION_DAYS,
  PURGE_QUEUE,
  PURGE_SCHEDULER_ID,
  RUN_QUEUE,
  runJobOptions,
  serializeReplyStreamEvent,
} from '@nebula-chat/contracts';
import {
  REPLY_STREAM_RECORD_TTL_SECONDS,
  runCancelKey,
  streamCancelKey,
  streamEndedKey,
  streamKey,
} from '@nebula-chat/redis';
import { closeDb, pool } from '@worker/db';
import { directReplyRepository } from '@worker/directReplies/directReplyRepository';
import type { ReplyStreamWriter } from '@worker/directReplies/directReplyStore';
import { streamChat } from '@worker/directReplies/streamChat';
import { createDirectReplyProcessor } from '@worker/jobs/directReply';
import { createClarifyingQuestionTimeoutProcessor } from '@worker/jobs/clarifyingQuestionTimeout';
import { createOwnKeyRewrapProcessor } from '@worker/jobs/ownKeyRewrap';
import { createOwnKeyValidationProcessor } from '@worker/jobs/ownKeyValidation';
import { createPurgeProcessor } from '@worker/jobs/purge';
import { createRunProcessor } from '@worker/jobs/run';
import { createLLM } from '@worker/llm/createLLM';
import { createKeyResolver } from '@worker/llm/keyResolver';
import { loadPrompts } from '@worker/llm/prompts';
import { invokeStructured } from '@worker/llm/structuredOutput';
import { modelCallRepository } from '@worker/modelCalls/modelCallRepository';
import { checkProviderKey } from '@worker/ownKeys/checkProviderKey';
import { createOwnKeyCrypto } from '@worker/ownKeys/ownKeyCrypto';
import { ownKeyRepository } from '@worker/ownKeys/ownKeyRepository';
import { purgeRepository } from '@worker/purge/purgeRepository';
import { redis } from '@worker/redis';
import { createCheckpointer } from '@worker/runs/checkpointer';
import { runRepository } from '@worker/runs/runRepository';
import { stepRepository } from '@worker/runs/stepRepository';
import { waitingRunRepository } from '@worker/runs/waitingRunRepository';
import { webFetchTool } from '@worker/tools/webFetch';
import { webSearchTool } from '@worker/tools/webSearch';

// Fixed, off-peak UTC; the Purge window is days wide, so the hour carries no meaning (ADR-0031).
const PURGE_CRON = '0 3 * * *';

// A provider's model list answers in well under this; a slower one is retried by the job.
const OWN_KEY_CHECK_TIMEOUT_MS = 10_000;

const start = async (): Promise<void> => {
  const stream: ReplyStreamWriter = {
    append: async (streamId, event) => {
      await redis.streams.append(streamKey(streamId), serializeReplyStreamEvent(event));
    },
    expire: (streamId) => redis.streams.expire(streamKey(streamId), env.STREAM_TTL_SECONDS),
    isCancelled: (streamId) => redis.flags.isRaised(streamCancelKey(streamId)),
    markEnded: (streamId) =>
      redis.flags.raise(streamEndedKey(streamId), REPLY_STREAM_RECORD_TTL_SECONDS),
  };
  // A missing prompt fails boot here rather than the first reply that needs it.
  const prompts = loadPrompts();
  const ownKeyCrypto = createOwnKeyCrypto(ownKeyConfig);
  const keys = createKeyResolver(
    { openai: env.OPENAI_API_KEY, anthropic: env.ANTHROPIC_API_KEY },
    { store: ownKeyRepository, crypto: ownKeyCrypto },
  );

  const processDirectReply = createDirectReplyProcessor({
    store: directReplyRepository,
    stream,
    cache: redis.cache,
    ledger: modelCallRepository,
    streamChat,
    prompts,
    keys,
    logger,
  });

  const timeoutQueue = new Queue(CLARIFYING_QUESTION_TIMEOUT_QUEUE, {
    connection: redis.dedicatedConnection(),
    defaultJobOptions: { removeOnComplete: true, removeOnFail: 100 },
  });
  const runQueue = new Queue(RUN_QUEUE, {
    connection: redis.dedicatedConnection(),
    defaultJobOptions: { removeOnComplete: 1_000, removeOnFail: 1_000 },
  });

  // Creates or migrates the `langgraph` schema before the first Run needs it.
  const checkpointer = await createCheckpointer(pool);

  const processRun = createRunProcessor({
    scheduleQuestionTimeout: async (runId, keyRefs) => {
      await timeoutQueue.add(
        'clarifying-question-timeout',
        { runId, ...(keyRefs && { keyRefs }) },
        { delay: env.CLARIFYING_QUESTION_TIMEOUT_MS, jobId: clarifyingQuestionTimeoutJobId(runId) },
      );
    },
    runs: runRepository,
    steps: stepRepository,
    stream,
    ledger: modelCallRepository,
    checkpointer,
    models: { structured: (request) => invokeStructured(request), chat: createLLM },
    prompts,
    keys,
    logger,
    toolbox: {
      web_search: webSearchTool({
        apiKey: env.TAVILY_API_KEY,
        keyless: env.TAVILY_KEYLESS,
        fetch: globalThis.fetch,
        timeoutMs: env.WEB_FETCH_TIMEOUT_MS,
        maxResults: 5,
      }),
      web_fetch: webFetchTool({
        apiKey: env.TAVILY_API_KEY,
        keyless: env.TAVILY_KEYLESS,
        fetch: globalThis.fetch,
        timeoutMs: env.WEB_FETCH_TIMEOUT_MS,
        maxChars: env.WEB_FETCH_MAX_CHARS,
      }),
    },
    limits: {
      turnCap: env.RUN_TURN_CAP,
      parallelDelegates: env.RUN_PARALLEL_DELEGATES,
      tokenBudget: env.RUN_TOKEN_BUDGET,
      handoffThreshold: env.RUN_HANDOFF_THRESHOLD,
      delegateTimeoutMs: env.RUN_DELEGATE_TIMEOUT_MS,
      delegateToolCallCap: env.RUN_DELEGATE_TOOL_CALL_CAP,
    },
    runTimeoutMs: env.RUN_TIMEOUT_MS,
  });

  // Production Redis bills per command: a new job still wakes the blocked fetch at once, and a crashed job is
  // retried within 5 minutes instead of 30 seconds (NEB-987).
  const idlePolling = { drainDelay: 60, stalledInterval: 5 * 60_000 };

  // BullMQ blocks on its connection, so it gets a dedicated one (maxRetriesPerRequest: null).
  const directReplies = new Worker(DIRECT_REPLY_QUEUE, processDirectReply, {
    ...idlePolling,
    connection: redis.dedicatedConnection(),
    concurrency: env.WORKER_CONCURRENCY,
  });
  const runs = new Worker(RUN_QUEUE, processRun, {
    ...idlePolling,
    connection: redis.dedicatedConnection(),
    concurrency: env.RUN_CONCURRENCY,
  });
  const timeouts = new Worker(
    CLARIFYING_QUESTION_TIMEOUT_QUEUE,
    createClarifyingQuestionTimeoutProcessor({
      runs: waitingRunRepository,
      checkpointer,
      isCancelled: (runId) => redis.flags.isRaised(runCancelKey(runId)),
      enqueueRun: async (job) => {
        await runQueue.add(
          'run',
          job,
          runJobOptions({ attempts: env.RUN_JOB_ATTEMPTS, backoffMs: env.RUN_JOB_BACKOFF_MS }),
        );
      },
      logger,
    }),
    { ...idlePolling, connection: redis.dedicatedConnection() },
  );
  const processPurge = createPurgeProcessor({
    store: purgeRepository,
    logger,
    now: () => new Date(),
    pendingDeletionDays: PENDING_DELETION_DAYS,
    guestInactiveDays: env.GUEST_INACTIVE_DAYS,
  });
  const ownKeyValidations = new Worker(
    OWN_KEY_VALIDATION_QUEUE,
    createOwnKeyValidationProcessor({
      store: ownKeyRepository,
      crypto: ownKeyCrypto,
      check: checkProviderKey(globalThis.fetch, OWN_KEY_CHECK_TIMEOUT_MS),
      logger,
    }),
    { ...idlePolling, connection: redis.dedicatedConnection() },
  );
  const ownKeyRewraps = new Worker(
    OWN_KEY_REWRAP_QUEUE,
    createOwnKeyRewrapProcessor({ store: ownKeyRepository, crypto: ownKeyCrypto, logger }),
    { ...idlePolling, connection: redis.dedicatedConnection() },
  );
  const purges = new Worker(PURGE_QUEUE, processPurge, {
    ...idlePolling,
    connection: redis.dedicatedConnection(),
  });
  const purgeQueue = new Queue(PURGE_QUEUE, {
    connection: redis.dedicatedConnection(),
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 60_000 },
      removeOnComplete: 30,
      removeOnFail: 30,
    },
  });
  // A scheduler with a fixed id: every instance upserts the same one, so the Purge fires once a day.
  await purgeQueue.upsertJobScheduler(PURGE_SCHEDULER_ID, { pattern: PURGE_CRON, tz: 'UTC' });
  for (const [queue, name] of [
    [directReplies, 'Direct reply'],
    [runs, 'Run'],
    [timeouts, 'Clarifying question timeout'],
    [purges, 'Purge'],
    [ownKeyValidations, 'Own key validation'],
    [ownKeyRewraps, 'Own key re-wrap'],
  ] as const) {
    queue.on('error', (err) => {
      // `warn`: the connection's own `redis.connection.failed` line is the outage's error.
      logEvent(
        componentLogger(logger, 'redis'),
        'warn',
        'job.queue.failed',
        { err },
        `${name} queue error`,
      );
    });
  }

  // Render's free plan has no background workers: the worker is a web service, and the
  // server's ping to /health on every enqueue is what wakes it (ADR-0013).
  const health = createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', timestamp: new Date().toISOString() }));
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => health.listen(env.PORT, '0.0.0.0', resolve));
  logEvent(
    logger,
    'info',
    'worker.started',
    { 'server.port': env.PORT },
    `Worker consuming ${DIRECT_REPLY_QUEUE} and ${RUN_QUEUE} · /health on :${env.PORT} (ready in ${process.uptime().toFixed(1)}s)`,
  );

  // Not awaited: it never rejects, and a Redis that is down must not hold up boot.
  void listenForLogLevelChanges({
    logger,
    pubsub: redis.pubsub,
    serviceName: SERVICE_NAME,
    instanceId: INSTANCE_ID,
  });

  const shutdown = createShutdown({
    logger,
    failedEvent: 'worker.shutdown.failed',
    // The worker finishes the replies and Runs in flight before Redis and Postgres go.
    close: async () => {
      await Promise.all([
        directReplies.close(),
        runs.close(),
        timeouts.close(),
        timeoutQueue.close(),
        runQueue.close(),
        purges.close(),
        ownKeyValidations.close(),
        ownKeyRewraps.close(),
        purgeQueue.close(),
        new Promise<void>((resolve) => health.close(() => resolve())),
      ]);
      await Promise.all([redis.close(), closeDb(), shutdownTelemetry()]);
    },
  });

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};

start().catch((err: unknown) => {
  logEvent(logger, 'fatal', 'worker.start.failed', { err }, 'Failed to start worker');
  process.exit(1);
});
