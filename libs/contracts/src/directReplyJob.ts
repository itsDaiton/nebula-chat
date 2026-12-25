import { z } from 'zod';
import { resolvedParametersSchema } from './models/parameters';
import { replyJobBaseSchema } from './replyJobBase';

/** The BullMQ queue the server enqueues Direct replies on and the worker consumes. */
export const DIRECT_REPLY_QUEUE = 'direct-replies';

/**
 * A Direct reply job: IDs (ADR-0013), the W3C trace context and the reply's Parameters. The worker loads
 * everything else from Postgres, so the payload never carries Message content.
 */
export const directReplyJobSchema = replyJobBaseSchema.extend({
  /** Bypasses the response cache and overwrites its entry. */
  regenerate: z.boolean().optional(),
  /** What the server resolved for the Session's Model; absent on a job queued before Sessions had Parameters. */
  parameters: resolvedParametersSchema.optional(),
});

export type DirectReplyJob = z.infer<typeof directReplyJobSchema>;
