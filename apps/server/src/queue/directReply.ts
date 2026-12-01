import { DIRECT_REPLY_QUEUE, directReplyJobSchema } from '@nebula-chat/contracts';
import type { DirectReplyJob } from '@nebula-chat/contracts';
import type { EventLogger } from '@nebula-chat/otel';
import { publish } from '@server/queue/publish';
import { pingWorker } from '@server/queue/workerPing';

/** Puts a Direct reply on the queue (payload checked against the contract), then pings the worker. */
export const enqueueDirectReply = async (
  job: DirectReplyJob,
  logger: EventLogger<'warn'>,
): Promise<void> => {
  await publish(DIRECT_REPLY_QUEUE, 'direct-reply', directReplyJobSchema.parse(job));
  void pingWorker(logger);
};
