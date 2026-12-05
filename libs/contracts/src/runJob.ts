import { z } from 'zod';
import { replyJobBaseSchema } from './replyJobBase';

/** The BullMQ queue the server enqueues Runs on and the worker consumes. */
export const RUN_QUEUE = 'runs';

/** A Run job: IDs only (ADR-0013) plus the W3C trace context; the worker loads the rest from Postgres. */
export const runJobSchema = replyJobBaseSchema.extend({
  runId: z.uuid(),
  /** Present when the job resumes a Run waiting on a Clarifying question: `null` means nobody answered in time. */
  resume: z.object({ answerMessageId: z.uuid().nullable() }).optional(),
});

export type RunJob = z.infer<typeof runJobSchema>;

/** Tries BullMQ gives a Run job, and the base of its exponential backoff; a retry resumes the Run from its checkpoint. */
export const DEFAULT_RUN_JOB_ATTEMPTS = 3;
export const DEFAULT_RUN_JOB_BACKOFF_MS = 5_000;

/** The job options every enqueue of a Run uses, whichever process adds the job. */
export const runJobOptions = ({
  attempts,
  backoffMs,
}: {
  attempts: number;
  backoffMs: number;
}) => ({
  attempts,
  backoff: { type: 'exponential' as const, delay: backoffMs },
});
