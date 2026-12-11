/** What a processor reads off a BullMQ job; a `Job` satisfies it. */
export type QueuedJob = {
  id?: string | undefined;
  data: unknown;
  // A Run job's retries: tries made before this one, and how many it gets in all.
  attemptsMade?: number;
  opts?: { attempts?: number };
};

// BullMQ counts the tries made before this one; the last try is the one a failure can no longer retry.
export const isFinalAttempt = (job: QueuedJob): boolean =>
  (job.attemptsMade ?? 0) + 1 >= (job.opts?.attempts ?? 1);
