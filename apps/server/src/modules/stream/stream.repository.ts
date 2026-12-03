import type { ReplyStreamReader } from '@nebula-chat/redis';
import { env } from '@server/env';
import { redis } from '@server/redis';

/** The server's half of the reply-stream protocol; the TTLs are the server's env, the keys the lib's. */
export const streamRepository = {
  saveOwner: (streamId: string, userId: string): Promise<void> =>
    redis.replyStreams.saveOwner(streamId, userId),
  findOwner: (streamId: string): Promise<string | null> => redis.replyStreams.findOwner(streamId),
  saveActive: (sessionId: string, streamId: string): Promise<void> =>
    redis.replyStreams.saveActive(sessionId, streamId),
  findActive: (sessionId: string): Promise<string | null> =>
    redis.replyStreams.findActive(sessionId),
  findLast: (sessionId: string): Promise<string | null> => redis.replyStreams.findLast(sessionId),
  isEnded: (streamId: string): Promise<boolean> => redis.replyStreams.isEnded(streamId),
  isExpired: (streamId: string): Promise<boolean> => redis.replyStreams.isExpired(streamId),
  requestCancel: (streamId: string): Promise<void> =>
    redis.replyStreams.requestCancel(streamId, env.STREAM_CANCEL_TTL_SECONDS),
  requestRunCancel: (runId: string): Promise<void> =>
    redis.replyStreams.requestRunCancel(runId, env.STREAM_CANCEL_TTL_SECONDS),
  open: (streamId: string): ReplyStreamReader => redis.replyStreams.open(streamId),
};
