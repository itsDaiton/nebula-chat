import { RUN_QUEUE, runJobOptions, runJobSchema } from '@nebula-chat/contracts';
import type { RunJob } from '@nebula-chat/contracts';
import { env } from '@server/env';
import { publish } from '@server/queue/publish';
import { pingWorker } from '@server/queue/workerPing';
import type { RequestLogger } from '@server/utils/http/requestLogger';

/** Puts a Run on the queue (payload checked against the contract), then pings the worker. */
export const enqueueRun = async (job: RunJob, logger: RequestLogger): Promise<void> => {
  await publish(
    RUN_QUEUE,
    'run',
    runJobSchema.parse(job),
    runJobOptions({ attempts: env.RUN_JOB_ATTEMPTS, backoffMs: env.RUN_JOB_BACKOFF_MS }),
  );
  void pingWorker(logger);
};
