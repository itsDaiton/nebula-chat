// Factory + toolkit
export { createRedis } from './factory';
export type { RedisToolkit } from './factory';

// Cache primitive
// Auth storage primitive (better-auth SecondaryStorage; first consumer of the
// reserved storage seam, M-6)
export type { AuthStore } from './authStore';

// Pub/sub primitive (fire-and-forget broadcast)
// Reply-stream protocol: both halves over one set of keys (ADR-0014)
export type { ReplyStreamReader } from './replyStreams';
export type { StreamEntry } from './streams';

// Key helpers (the lib owns the key/hash scheme)
export { replyCacheKey, REPLY_STREAM_RECORD_TTL_SECONDS } from './keys';

// Config
