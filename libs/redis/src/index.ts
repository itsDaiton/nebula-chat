// Factory + toolkit
export { createRedis } from './factory';
export type { RedisToolkit } from './factory';

// Auth storage primitive (better-auth SecondaryStorage)
export type { AuthStore } from './authStore';

// Reply-stream protocol: both halves over one set of keys (ADR-0014)
export type { ReplyStreamReader } from './replyStreams';
export type { StreamEntry } from './streams';

// Key helpers (the lib owns the key/hash scheme)
export { replyCacheKey, REPLY_STREAM_RECORD_TTL_SECONDS } from './keys';
