import type { Redis } from 'ioredis';
import { afterConnect } from './connector';
import type { RedisFlags } from './flags';
import {
  REPLY_STREAM_RECORD_TTL_SECONDS,
  runCancelKey,
  sessionStreamKey,
  streamCancelKey,
  streamEndedKey,
  streamKey,
  streamOwnerKey,
} from './keys';
import type { RedisStreams, StreamEntry } from './streams';
import type { Connect } from './types';

/** The subset of the ioredis client the reply-stream records (owner, active stream) are read and written with. */
type RecordConnection = Pick<Redis, 'get'> & {
  set(key: string, value: string, expiryMode: 'EX', ttlSeconds: number): Promise<unknown>;
};

/** Tails one reply stream over a dedicated connection; `close` drops it and rejects a read in flight. */
export type ReplyStreamReader = {
  read: (afterId: string, blockMs: number) => Promise<StreamEntry[]>;
  close: () => void;
};

/**
 * The reply-stream protocol (ADR-0014), both halves over one set of keys: the worker appends and
 * ends a stream and polls its cancel flag; the server records the owner and latest stream, reads
 * the flags and relays. Errors propagate: a Redis failure never reads as "not ended" or "not cancelled".
 */
export type ReplyStreams = {
  /** Appends one serialized event and resolves to its entry id. */
  append(streamId: string, payload: string): Promise<string>;
  /** Deletes the stream once `ttlSeconds` have passed; Postgres holds the durable reply. */
  expire(streamId: string, ttlSeconds: number): Promise<void>;
  /** Records that the stream has its terminal event, so the server stops naming it in flight. */
  markEnded(streamId: string): Promise<void>;
  /** Whether the stream has its terminal event. */
  isEnded(streamId: string): Promise<boolean>;
  /** Whether the stream ended and its TTL has since passed; one that never ended is still queued, not expired. */
  isExpired(streamId: string): Promise<boolean>;
  /** Asks the worker to stop the reply for `ttlSeconds`. */
  requestCancel(streamId: string, ttlSeconds: number): Promise<void>;
  /** Whether the User asked to stop the reply. */
  isCancelled(streamId: string): Promise<boolean>;
  /** Cancels a Run waiting on a Clarifying question, which has no stream to poll. */
  requestRunCancel(runId: string, ttlSeconds: number): Promise<void>;
  isRunCancelled(runId: string): Promise<boolean>;
  /** Keeps the User a stream belongs to: the assistant Message only exists once the worker finishes it. */
  saveOwner(streamId: string, userId: string): Promise<void>;
  /** The User a stream belongs to, or `null` for an unknown or expired one. */
  findOwner(streamId: string): Promise<string | null>;
  /** Records `streamId` as the Session's latest reply, so a page reloaded mid-reply can re-attach. */
  saveActive(sessionId: string, streamId: string): Promise<void>;
  /** The Session's reply still being produced, or `null` once its stream has ended. */
  findActive(sessionId: string): Promise<string | null>;
  /** The Session's latest reply stream, ended or not: a Run waiting on a question is named by it. */
  findLast(sessionId: string): Promise<string | null>;
  /** A reader on a dedicated connection; close it when done. */
  open(streamId: string): ReplyStreamReader;
};

type CreateReplyStreamsDeps = {
  connection: RecordConnection;
  connect: Connect;
  streams: RedisStreams;
  flags: RedisFlags;
};

export const createReplyStreams = ({
  connection,
  connect,
  streams,
  flags,
}: CreateReplyStreamsDeps): ReplyStreams => {
  const run = afterConnect(connect);

  const isEnded = (streamId: string): Promise<boolean> => flags.isRaised(streamEndedKey(streamId));
  const findLast = (sessionId: string): Promise<string | null> =>
    run(() => connection.get(sessionStreamKey(sessionId)));

  return {
    append: (streamId, payload) => streams.append(streamKey(streamId), payload),
    expire: (streamId, ttlSeconds) => streams.expire(streamKey(streamId), ttlSeconds),
    markEnded: (streamId) => flags.raise(streamEndedKey(streamId), REPLY_STREAM_RECORD_TTL_SECONDS),
    isEnded,
    isExpired: async (streamId) =>
      (await isEnded(streamId)) && !(await streams.exists(streamKey(streamId))),
    requestCancel: (streamId, ttlSeconds) => flags.raise(streamCancelKey(streamId), ttlSeconds),
    isCancelled: (streamId) => flags.isRaised(streamCancelKey(streamId)),
    requestRunCancel: (runId, ttlSeconds) => flags.raise(runCancelKey(runId), ttlSeconds),
    isRunCancelled: (runId) => flags.isRaised(runCancelKey(runId)),
    saveOwner: async (streamId, userId) => {
      // Outlives the stream itself, and a job that waits for a sleeping worker.
      await run(() =>
        connection.set(streamOwnerKey(streamId), userId, 'EX', REPLY_STREAM_RECORD_TTL_SECONDS),
      );
    },
    findOwner: (streamId) => run(() => connection.get(streamOwnerKey(streamId))),
    saveActive: async (sessionId, streamId) => {
      await run(() =>
        connection.set(
          sessionStreamKey(sessionId),
          streamId,
          'EX',
          REPLY_STREAM_RECORD_TTL_SECONDS,
        ),
      );
    },
    findActive: async (sessionId) => {
      const streamId = await findLast(sessionId);
      return streamId === null || (await isEnded(streamId)) ? null : streamId;
    },
    findLast,
    open: (streamId) => {
      const reader = streams.openReader();
      const key = streamKey(streamId);
      return {
        read: (afterId, blockMs) => reader.read(key, afterId, { blockMs }),
        close: () => reader.close(),
      };
    },
  };
};
