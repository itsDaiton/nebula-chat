import { Queue } from 'bullmq';
import type { Job, JobsOptions } from 'bullmq';
import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobId,
  DIRECT_REPLY_QUEUE,
  directReplyJobSchema,
  OWN_KEY_VALIDATION_QUEUE,
  ownKeyValidationJobSchema,
  RUN_QUEUE,
  runJobSchema,
  runJobOptions,
} from '@nebula-chat/contracts';
import type { DirectReplyJob, OwnKeyValidationJob, RunJob } from '@nebula-chat/contracts';
import { injectTraceContext, logEvent, SpanKind, withSpan } from '@nebula-chat/otel';
import type { EventLogger } from '@nebula-chat/otel';
import { env } from '@server/env';
import { redis } from '@server/redis';

// A cold start on Render's free plan takes up to a minute; the ping only has to start it.
const WORKER_PING_TIMEOUT_MS = 90_000;

const queues = new Map<string, Queue>();

// Built on first use: BullMQ connects as soon as a Queue exists, and nothing that only
// builds the app (the OpenAPI script, route tests) should open a Redis connection.
const queue = (name: string): Queue => {
  let existing = queues.get(name);
  if (!existing) {
    existing = new Queue(name, {
      connection: redis.dedicatedConnection(),
      // Finished jobs are only bookkeeping: the reply is in Postgres and on its stream.
      defaultJobOptions: { removeOnComplete: 1_000, removeOnFail: 1_000 },
    });
    queues.set(name, existing);
  }
  return existing;
};

// The enqueue is a producer span whose context rides in the payload.
const publish = async (
  name: string,
  jobName: string,
  payload: object,
  options?: JobsOptions,
): Promise<void> => {
  await withSpan(
    `${name} publish`,
    {
      kind: SpanKind.PRODUCER,
      attributes: {
        'messaging.system': 'bullmq',
        'messaging.destination.name': name,
        'messaging.operation.type': 'publish',
      },
    },
    () => {
      const data = { ...payload, ...injectTraceContext() };
      return options ? queue(name).add(jobName, data, options) : queue(name).add(jobName, data);
    },
  );
};

// Render's edge can answer 429 or 5xx without waking the service, so one miss is retried.
const PING_ATTEMPTS = 3;
const PING_RETRY_DELAY_MS = 5_000;
const PING_DIAGNOSTIC_HEADERS = ['server', 'retry-after', 'via', 'x-render-routing', 'cf-ray'];

const isTransient = (status: number): boolean => status === 429 || status >= 500;

// Names who answered: the log catalogue has no keys for it, so it rides in the error message.
const describeAnswer = async (res: Response): Promise<string> => {
  const headers = PING_DIAGNOSTIC_HEADERS.flatMap((name) => {
    const value = res.headers.get(name);
    return value ? [`${name}: ${value}`] : [];
  });
  const body = (await res.text().catch(() => '')).slice(0, 200);
  return [...headers, ...(body ? [`body: ${body}`] : [])].join(', ');
};

const pingOnce = async (): Promise<Response> =>
  fetch(new URL('/health', env.WORKER_URL), {
    signal: AbortSignal.timeout(WORKER_PING_TIMEOUT_MS),
  });

const pingAttempt = async (attempt: number): Promise<void> => {
  const res = await pingOnce();
  if (res.ok) return;
  if (attempt < PING_ATTEMPTS && isTransient(res.status)) {
    await new Promise((resolve) => setTimeout(resolve, PING_RETRY_DELAY_MS));
    return pingAttempt(attempt + 1);
  }
  const detail = await describeAnswer(res);
  const suffix = detail ? ` (${detail})` : '';
  throw new Error(`Worker /health answered ${res.status}${suffix}`);
};

// Wakes a sleeping free-plan worker (ADR-0013). Never rejects: a failed ping is only logged,
// since the job waits in the queue either way.
export const pingWorker = async (logger: EventLogger<'warn'>): Promise<void> => {
  try {
    await pingAttempt(1);
  } catch (err) {
    logEvent(
      logger,
      'warn',
      'worker.ping.failed',
      { err },
      'Worker ping failed; the job waits in the queue until a worker is up',
    );
  }
};

/** Puts a Direct reply on the queue (payload checked against the contract), then pings the worker. */
export const enqueueDirectReply = async (
  job: DirectReplyJob,
  logger: EventLogger<'warn'>,
): Promise<void> => {
  await publish(DIRECT_REPLY_QUEUE, 'direct-reply', directReplyJobSchema.parse(job));
  void pingWorker(logger);
};

/** Puts a Run on the queue (payload checked against the contract), then pings the worker. */
export const enqueueRun = async (job: RunJob, logger: EventLogger<'warn'>): Promise<void> => {
  await publish(
    RUN_QUEUE,
    'run',
    runJobSchema.parse(job),
    runJobOptions({ attempts: env.RUN_JOB_ATTEMPTS, backoffMs: env.RUN_JOB_BACKOFF_MS }),
  );
  void pingWorker(logger);
};

/** Asks the worker to check a stored Own key against its provider, then pings it awake. */
export const enqueueOwnKeyValidation = async (
  job: OwnKeyValidationJob,
  logger: EventLogger<'warn'>,
): Promise<void> => {
  await publish(
    OWN_KEY_VALIDATION_QUEUE,
    'own-key-validation',
    ownKeyValidationJobSchema.parse(job),
  );
  void pingWorker(logger);
};

// The job may already be active or gone, which means the wait has ended: nothing to remove or promote.
const timeoutJob = async (runId: string) =>
  queue(CLARIFYING_QUESTION_TIMEOUT_QUEUE).getJob(clarifyingQuestionTimeoutJobId(runId));

/** Drops a Run's timeout job once its answer has settled the wait. */
export const removeClarifyingQuestionTimeout = async (runId: string): Promise<void> => {
  try {
    await (await timeoutJob(runId))?.remove();
  } catch {
    // An active job finds the Run no longer waiting and does nothing.
  }
};

/** Makes a waiting Run's timeout job fire now, so the worker ends it `cancelled`; pings a sleeping worker. */
export const promoteClarifyingQuestionTimeout = async (
  runId: string,
  logger: EventLogger<'warn'>,
): Promise<void> => {
  try {
    await (await timeoutJob(runId))?.promote();
  } catch {
    // Not delayed any more: the wait has already ended.
  }
  void pingWorker(logger);
};

// The queues the server produces to; Operations shows their counts and failed jobs.
const INSPECTED_QUEUES = [
  DIRECT_REPLY_QUEUE,
  RUN_QUEUE,
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
] as const;

type InspectedQueue = (typeof INSPECTED_QUEUES)[number];

const LATEST_FAILED_JOBS = 20;
const FAILED_REASON_MAX_LENGTH = 500;

// The Run job schema's `runId` also matches a Clarifying question timeout job, which is about a Run too.
const runIdOf = runJobSchema.pick({ runId: true });

// An allowlist: nothing else from the payload ever leaves the server.
const toFailedJob = (queueName: InspectedQueue, job: Job) => ({
  id: String(job.id),
  queue: queueName,
  failedAt: new Date(job.finishedOn ?? job.timestamp),
  attemptsMade: job.attemptsMade,
  error: (job.failedReason ?? '').slice(0, FAILED_REASON_MAX_LENGTH),
  runId: runIdOf.safeParse(job.data).data?.runId ?? null,
});

const inspectQueue = async (name: InspectedQueue) => {
  const [counts, failed] = await Promise.all([
    queue(name).getJobCounts('waiting', 'active', 'delayed', 'failed'),
    queue(name).getFailed(0, LATEST_FAILED_JOBS - 1),
  ]);
  return {
    counts: {
      name,
      waiting: counts.waiting ?? 0,
      active: counts.active ?? 0,
      delayed: counts.delayed ?? 0,
      failed: counts.failed ?? 0,
    },
    failedJobs: failed.map((job) => toFailedJob(name, job)),
  };
};

/** Reads what Redis holds for each produced-to queue; never pings the worker or adds a job. */
export const inspectQueues = async () => {
  const inspected = await Promise.all(INSPECTED_QUEUES.map(inspectQueue));
  return {
    queues: inspected.map(({ counts }) => counts),
    failedJobs: inspected
      .flatMap(({ failedJobs }) => failedJobs)
      .sort((a, b) => b.failedAt.getTime() - a.failedAt.getTime())
      .slice(0, LATEST_FAILED_JOBS),
  };
};

export const closeQueue = async (): Promise<void> => {
  await Promise.all([...queues.values()].map((q) => q.close()));
};
