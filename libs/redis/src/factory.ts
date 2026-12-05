import type { Redis } from 'ioredis';
import { createConnectionManager } from './connection';
import { createCache } from './cache';
import type { RedisCache } from './cache';
import { createAuthStore } from './authStore';
import type { AuthStore } from './authStore';
import { createPubSub } from './pubsub';
import type { RedisPubSub } from './pubsub';
import { createFlags } from './flags';
import { createStreams } from './streams';
import { createReplyStreams } from './replyStreams';
import type { ReplyStreams } from './replyStreams';
import type { RedisConfig } from './types';

/**
 * The namespaced toolkit `createRedis` returns: `authStore` (better-auth), `pubsub` (runtime log levels, ADR-0020) and `replyStreams` (ADR-0014);
 * `lock` is a designed-for seam.
 */
export type RedisToolkit = {
  cache: RedisCache;
  /**
   * better-auth's `SecondaryStorage` over Redis — sessions, verification records
   * and rate-limit counters. NOT fail-open: Redis errors propagate (ADR-0010 §3).
   */
  authStore: AuthStore;
  /** Fire-and-forget broadcast to every subscribed process (ADR-0020). */
  pubsub: RedisPubSub;
  /** The reply-stream protocol, worker and server halves (ADR-0014). */
  replyStreams: ReplyStreams;
  /** Raw ioredis instance: the main command connection. */
  connection: Redis;
  /**
   * A new connection of its own, for a library that blocks on one (BullMQ). It
   * has `maxRetriesPerRequest: null` and an offline queue; `close()` closes it.
   */
  dedicatedConnection(): Redis;
  /**
   * Opens the connection now; resolves once ready or rejects if that attempt fails (ioredis keeps retrying). Call it unawaited at startup.
   */
  connect(): Promise<void>;
  /** Tears down every connection the toolkit owns. */
  close(): Promise<void>;
};

/**
 * The single entry point. Owns an internal connection manager and exposes
 * primitives over it; one `close()` tears everything down.
 */
export const createRedis = (config: RedisConfig): RedisToolkit => {
  const manager = createConnectionManager(config.redisUrl, config.logger);
  const cache = createCache({ connection: manager.main, logger: config.logger });
  const authStore = createAuthStore({ connection: manager.main, connect: manager.connect });
  const pubsub = createPubSub({
    publisher: manager.main,
    connect: manager.connect,
    subscriber: manager.subscriber,
  });

  const streams = createStreams({
    writer: manager.main,
    connect: manager.connect,
    readerConnection: manager.dedicated,
  });

  const flags = createFlags({ connection: manager.main, connect: manager.connect });

  const replyStreams = createReplyStreams({
    connection: manager.main,
    connect: manager.connect,
    streams,
    flags,
  });

  return {
    cache,
    authStore,
    pubsub,
    replyStreams,
    connection: manager.main,
    dedicatedConnection: manager.dedicated,
    connect: manager.connect,
    close: () => manager.close(),
  };
};
