import { z } from 'zod';
import { replyJobBaseSchema } from './replyJobBase';

/** The BullMQ queue the server enqueues Direct replies on and the worker consumes. */
export const DIRECT_REPLY_QUEUE = 'direct-replies';

/**
 * A Direct reply job: IDs only (ADR-0013) plus the W3C trace context. The worker loads everything
 * else from Postgres, so the payload never carries Message content.
 */
export const directReplyJobSchema = replyJobBaseSchema.extend({
  /** Bypasses the response cache and overwrites its entry. */
  regenerate: z.boolean().optional(),
});

export type DirectReplyJob = z.infer<typeof directReplyJobSchema>;
