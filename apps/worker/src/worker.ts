import { createShutdown, initTelemetry, logEvent, shutdownTelemetry } from '@nebula-chat/otel';
import { env, ownKeyConfig } from '@worker/env';
import { llmConcurrencyLimiter } from '@worker/llm/concurrencyLimiter';
import { logger, SERVICE_NAME } from '@worker/logger';

initTelemetry(SERVICE_NAME, { logger, telemetryEnv: env });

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
  WORKER_PRESENCE_CHANNEL,
} from '@nebula-chat/contracts';
import { createBootRegistry } from '@worker/boot/bootRegistry';
import { startHealthServer } from '@worker/boot/healthServer';
import { replyStreamWriter as stream } from '@worker/boot/replyStreamWriter';
import { runLimitsFromEnv, runToolbox } from '@worker/boot/runDeps';
import { closeDb, pool } from '@worker/db';
import { directReplyRepository } from '@worker/directReplies/directReplyRepository';
import { streamChat } from '@worker/directReplies/streamChat';
import { createDirectReplyProcessor } from '@worker/jobs/directReply';
import { createClarifyingQuestionTimeoutProcessor } from '@worker/jobs/questionTimeout';
import { enqueueRun } from '@worker/jobs/enqueueRun';
import { createOwnKeyRewrapProcessor } from '@worker/jobs/ownKeyRewrap';
import { createOwnKeyValidationProcessor } from '@worker/jobs/ownKeyValidation';
import { createPurgeProcessor } from '@worker/jobs/purge';
import { createRunProcessor } from '@worker/jobs/run';
import { schedulePurge } from '@worker/jobs/schedulePurge';
import { createLLM } from '@worker/llm/createLLM';
import { createKeyResolver, operatorKeysFrom } from '@worker/ownKeys/keyResolver';
import { loadPrompts } from '@worker/llm/prompts';
import { invokeStructured } from '@worker/llm/structuredOutput';
import { createMockProvider } from '@worker/mock/mockProvider';
import { modelCallRepository } from '@worker/modelCalls/modelCallRepository';
import { checkProviderKey } from '@worker/ownKeys/checkProviderKey';
import { createOwnKeyCrypto } from '@worker/ownKeys/ownKeyCrypto';
import { ownKeyRepository } from '@worker/ownKeys/ownKeyRepository';
import { purgeRepository } from '@worker/purge/purgeRepository';
import { redis } from '@worker/redis';
import { createCheckpointer } from '@worker/runs/graph/checkpointer';
import { runRepository } from '@worker/runs/stores/runRepository';
import { stepRepository } from '@worker/runs/stores/stepRepository';
import { waitingRunRepository } from '@worker/runs/stores/waitingRepository';

const start = async (): Promise<void> => {
  llmConcurrencyLimiter.concurrency = env.LLM_MAX_CONCURRENT_CALLS;
  const boot = createBootRegistry(logger);
  // A missing prompt fails boot here rather than the first reply that needs it.
  const prompts = loadPrompts();
  const ownKeyCrypto = createOwnKeyCrypto(ownKeyConfig);
  const keys = createKeyResolver(operatorKeysFrom(env), {
    store: ownKeyRepository,
    crypto: ownKeyCrypto,
  });
  const mockProvider = createMockProvider();
  const retry = { attempts: env.RUN_JOB_ATTEMPTS, backoffMs: env.RUN_JOB_BACKOFF_MS };

  const timeoutQueue = boot.openQueue(CLARIFYING_QUESTION_TIMEOUT_QUEUE, {
    removeOnComplete: true,
    removeOnFail: 100,
  });
  const runQueue = boot.openQueue(RUN_QUEUE, { removeOnComplete: 1_000, removeOnFail: 1_000 });
  const purgeQueue = boot.openQueue(PURGE_QUEUE, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 60_000 },
    removeOnComplete: 30,
    removeOnFail: 30,
  });

  // Creates or migrates the `langgraph` schema before the first Run needs it.
  const checkpointer = await createCheckpointer(pool);

  boot.startWorker({
    queue: DIRECT_REPLY_QUEUE,
    label: 'Direct reply',
    concurrency: env.WORKER_CONCURRENCY,
    processor: createDirectReplyProcessor({
      store: directReplyRepository,
      stream,
      pubsub: redis.pubsub,
      cache: redis.cache,
      ledger: modelCallRepository,
      streamChat,
      prompts,
      keys,
      mock: { mode: env.MOCK_MODE, baseUrl: mockProvider.baseUrl },
      logger,
    }),
  });
  boot.startWorker({
    queue: RUN_QUEUE,
    label: 'Run',
    concurrency: env.RUN_CONCURRENCY,
    processor: createRunProcessor({
      scheduleQuestionTimeout: async (runId, questionMessageId, keyRefs) => {
        await timeoutQueue.add(
          CLARIFYING_QUESTION_TIMEOUT_QUEUE,
          { runId, questionMessageId, ...(keyRefs && { keyRefs }) },
          {
            delay: env.CLARIFYING_QUESTION_TIMEOUT_MS,
            jobId: clarifyingQuestionTimeoutJobId(questionMessageId),
          },
        );
      },
      runs: runRepository,
      steps: stepRepository,
      stream,
      pubsub: redis.pubsub,
      ledger: modelCallRepository,
      checkpointer,
      models: { structured: (request) => invokeStructured(request), chat: createLLM },
      prompts,
      keys,
      logger,
      toolbox: runToolbox(),
      limits: runLimitsFromEnv(),
      runTimeoutMs: env.RUN_TIMEOUT_MS,
      mockMode: env.MOCK_MODE,
    }),
  });
  boot.startWorker({
    queue: CLARIFYING_QUESTION_TIMEOUT_QUEUE,
    label: 'Clarifying question timeout',
    processor: createClarifyingQuestionTimeoutProcessor({
      runs: waitingRunRepository,
      checkpointer,
      isCancelled: (runId) => redis.replyStreams.isRunCancelled(runId),
      enqueueRun: (job) => enqueueRun(runQueue, job, retry),
      pubsub: redis.pubsub,
      logger,
    }),
  });
  boot.startWorker({
    queue: PURGE_QUEUE,
    label: 'Purge',
    processor: createPurgeProcessor({
      store: purgeRepository,
      logger,
      now: () => new Date(),
      pendingDeletionDays: PENDING_DELETION_DAYS,
      guestInactiveDays: env.GUEST_INACTIVE_DAYS,
    }),
  });
  boot.startWorker({
    queue: OWN_KEY_VALIDATION_QUEUE,
    label: 'Own key validation',
    processor: createOwnKeyValidationProcessor({
      store: ownKeyRepository,
      crypto: ownKeyCrypto,
      check: checkProviderKey(globalThis.fetch, env.OWN_KEY_CHECK_TIMEOUT_MS),
      pubsub: redis.pubsub,
      logger,
    }),
  });
  boot.startWorker({
    queue: OWN_KEY_REWRAP_QUEUE,
    label: 'Own key re-wrap',
    processor: createOwnKeyRewrapProcessor({
      store: ownKeyRepository,
      crypto: ownKeyCrypto,
      logger,
    }),
  });
  // Not a BullMQ scheduler: its delayed job makes an idle worker poll Redis every 10 s (ADR-0031).
  await purgeQueue.removeJobScheduler(PURGE_SCHEDULER_ID);
  const stopPurgeSchedule = schedulePurge(purgeQueue, logger);

  const closeHealth = await startHealthServer(env.PORT);
  logEvent(
    logger,
    'info',
    'worker.started',
    { 'server.port': env.PORT },
    `Worker consuming ${DIRECT_REPLY_QUEUE} and ${RUN_QUEUE} · /health on :${env.PORT} (ready in ${process.uptime().toFixed(1)}s)`,
  );

  // Being subscribed is the signal, so messages are ignored. Not awaited: a Redis that is down must not hold up boot.
  redis.pubsub
    .subscribe(WORKER_PRESENCE_CHANNEL, () => undefined)
    .catch((err: unknown) => {
      logEvent(
        logger,
        'warn',
        'worker.presence.failed',
        { err },
        'Could not subscribe to the presence channel; Operations shows this worker as not answering',
      );
    });

  const shutdown = createShutdown({
    logger,
    failedEvent: 'worker.shutdown.failed',
    // The worker finishes the replies and Runs in flight before Redis and Postgres go.
    close: async () => {
      stopPurgeSchedule();
      await Promise.all([boot.closeAll(), closeHealth()]);
      await Promise.all([mockProvider.stop(), redis.close(), closeDb(), shutdownTelemetry()]);
    },
  });

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
};

start().catch((err: unknown) => {
  logEvent(logger, 'fatal', 'worker.start.failed', { err }, 'Failed to start worker');
  process.exit(1);
});
