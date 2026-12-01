import { RUN_QUEUE, runJobOptions, runJobSchema } from '@nebula-chat/contracts';
import type { RunJob } from '@nebula-chat/contracts';
import type { EventLogger } from '@nebula-chat/otel';
import { env } from '@server/env';
import { publish } from '@server/queue/publish';
import { pingWorker } from '@server/queue/workerPing';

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
