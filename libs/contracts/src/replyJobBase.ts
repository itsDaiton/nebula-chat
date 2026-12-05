import { z } from 'zod';
import { ownKeyRefsSchema } from './ownKeyRefs';

/** The fields every reply job carries: IDs only (ADR-0013) plus the W3C trace context, never Message content. */
export const replyJobBaseSchema = z.object({
  /** The User who sent the Message and owns the Session. */
  userId: z.uuid(),
  sessionId: z.uuid(),
  /** The user Message this reply answers. */
  messageId: z.uuid(),
  /** The reply stream's key, and the id the assistant Message is persisted under. */
  streamId: z.uuid(),
  /** The stored Own key each provider's Model call uses; absent means the Operator key. */
  keyRefs: ownKeyRefsSchema.optional(),
  /** The server's W3C trace context; absent on a job enqueued outside a span. */
  traceparent: z.string().optional(),
  tracestate: z.string().optional(),
});
