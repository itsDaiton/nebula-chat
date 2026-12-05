import { runJobOptions, runJobSchema } from '@nebula-chat/contracts';
import type { RunJob } from '@nebula-chat/contracts';
import { injectTraceContext } from '@nebula-chat/otel';

type RunQueue = {
  add: (name: string, data: RunJob, options: ReturnType<typeof runJobOptions>) => Promise<unknown>;
};

// The server enqueues a Run the same way: checked against the contract, the trace carried in the payload.
export const enqueueRun = async (
  queue: RunQueue,
  job: RunJob,
  retry: { attempts: number; backoffMs: number },
): Promise<void> => {
  await queue.add(
    'run',
    { ...runJobSchema.parse(job), ...injectTraceContext() },
    runJobOptions(retry),
  );
};
