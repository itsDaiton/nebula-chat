import type { Job } from 'bullmq';
import { runJobSchema } from '@nebula-chat/contracts';
import {
  FAILED_REASON_MAX_LENGTH,
  LATEST_FAILED_JOBS,
} from '@server/modules/admin/operations/operations.limits';
import { PRODUCED_QUEUES } from '@server/queue/producedQueues';
import type { ProducedQueue } from '@server/queue/producedQueues';
import { queue } from '@server/queue/queues';

// The Run job schema's `runId` also matches a Clarifying question timeout job, which is about a Run too.
const runIdOf = runJobSchema.pick({ runId: true });

// An allowlist: nothing else from the payload ever leaves the server.
const toFailedJob = (queueName: ProducedQueue, job: Job) => ({
  id: String(job.id),
  queue: queueName,
  failedAt: new Date(job.finishedOn ?? job.timestamp),
  attemptsMade: job.attemptsMade,
  error: (job.failedReason ?? '').slice(0, FAILED_REASON_MAX_LENGTH),
  runId: runIdOf.safeParse(job.data).data?.runId ?? null,
});

const inspectQueue = async (name: ProducedQueue) => {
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

export const adminOperationsRepository = {
  /** Reads what Redis holds for each produced-to queue; never pings the worker or adds a job. */
  async inspectQueues() {
    const inspected = await Promise.all(PRODUCED_QUEUES.map(inspectQueue));
    return {
      queues: inspected.map(({ counts }) => counts),
      failedJobs: inspected
        .flatMap(({ failedJobs }) => failedJobs)
        .sort((a, b) => b.failedAt.getTime() - a.failedAt.getTime())
        .slice(0, LATEST_FAILED_JOBS),
    };
  },
};
