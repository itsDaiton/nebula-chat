import { RUN_QUEUE, runJobSchema } from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { isFinalAttempt } from '@worker/jobs/queuedJob';
import { executeRun } from '@worker/runs/executeRun';
import type { RunDeps } from '@worker/runs/executeRun';

// Throws only so BullMQ retries a Run that resumes; a payload breaking the contract has no stream, so it is logged and dropped.
export const createRunProcessor = defineProcessor<typeof runJobSchema, RunDeps>({
  queue: RUN_QUEUE,
  label: 'Run',
  schema: runJobSchema,
  component: 'chat',
  carrier: (job) => job,
  attributes: (job) => ({
    'user.id': job.userId,
    'nebula.session.id': job.sessionId,
    'nebula.message.id': job.messageId,
    'nebula.reply.message.id': job.streamId,
    'nebula.run.id': job.runId,
  }),
  run: (payload, { deps, logger, job }) =>
    executeRun(payload, { ...deps, logger }, { finalAttempt: isFinalAttempt(job) }),
});
