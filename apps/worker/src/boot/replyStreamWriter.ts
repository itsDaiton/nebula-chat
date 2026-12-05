import { serializeReplyStreamEvent } from '@nebula-chat/contracts';
import { env } from '@worker/env';
import { redis } from '@worker/redis';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';

export const replyStreamWriter: ReplyStreamWriter = {
  append: async (streamId, event) => {
    await redis.replyStreams.append(streamId, serializeReplyStreamEvent(event));
  },
  expire: (streamId) => redis.replyStreams.expire(streamId, env.STREAM_TTL_SECONDS),
  isCancelled: (streamId) => redis.replyStreams.isCancelled(streamId),
  markEnded: (streamId) => redis.replyStreams.markEnded(streamId),
};
