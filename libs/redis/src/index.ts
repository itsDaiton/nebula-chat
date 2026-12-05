// Factory + toolkit
export { createRedis } from './factory';
export type { RedisToolkit } from './factory';

// Cache primitive
export type { RedisCache } from './cache';

// Auth storage primitive (better-auth SecondaryStorage; first consumer of the
// reserved storage seam, M-6)
export type { AuthStore } from './authStore';

// Pub/sub primitive (fire-and-forget broadcast)
export type { RedisPubSub } from './pubsub';

// Reply-stream protocol: both halves over one set of keys (ADR-0014)
export type { ReplyStreams, ReplyStreamReader } from './replyStreams';
export type { StreamEntry } from './streams';

// Key helpers (the lib owns the key/hash scheme)
export {
  hashText,
  buildKey,
  authKey,
  replyCacheKey,
  REPLY_STREAM_RECORD_TTL_SECONDS,
} from './keys';

// Config
export type { RedisConfig } from './types';
export type { CacheConnection } from './cache';
export type { AuthStoreConnection } from './authStore';
export type { PublishConnection, SubscribeConnection } from './pubsub';
