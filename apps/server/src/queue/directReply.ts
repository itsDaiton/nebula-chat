import { DIRECT_REPLY_QUEUE, directReplyJobSchema } from '@nebula-chat/contracts';
import type { DirectReplyJob } from '@nebula-chat/contracts';
import { publish } from '@server/queue/publish';
import { pingWorker } from '@server/queue/workerPing';
import type { RequestLogger } from '@server/utils/http/requestLogger';

/** Puts a Direct reply on the queue (payload checked against the contract), then pings the worker. */
export const enqueueDirectReply = async (
  job: DirectReplyJob,
  logger: RequestLogger,
): Promise<void> => {
  await publish(DIRECT_REPLY_QUEUE, 'direct-reply', directReplyJobSchema.parse(job));
  void pingWorker(logger);
};
