import { DIRECT_REPLY_QUEUE, directReplyJobSchema } from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { executeDirectReply } from '@worker/directReplies/executeDirectReply';
import type { DirectReplyDeps } from '@worker/directReplies/executeDirectReply';

// Never throws: a failed reply is told on its stream; a payload breaking the contract has no stream, so it is logged and dropped.
export const createDirectReplyProcessor = defineProcessor<
  typeof directReplyJobSchema,
  DirectReplyDeps
>({
  queue: DIRECT_REPLY_QUEUE,
  label: 'Direct reply',
  schema: directReplyJobSchema,
  component: 'chat',
  carrier: (job) => job,
  attributes: (job) => ({
    'user.id': job.userId,
    'nebula.session.id': job.sessionId,
    'nebula.message.id': job.messageId,
    'nebula.reply.message.id': job.streamId,
  }),
  run: (payload, { deps, logger }) => executeDirectReply(payload, { ...deps, logger }),
});
