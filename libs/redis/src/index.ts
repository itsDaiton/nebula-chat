// Factory + toolkit
export { createRedis } from './factory';
export type { RedisToolkit } from './factory';
export type { RedisPubSub } from './pubsub';

// Auth storage primitive (better-auth SecondaryStorage)
export type { AuthStore } from './authStore';

// Reply-stream protocol: both halves over one set of keys (ADR-0014)
export type { ReplyStreamReader } from './replyStreams';
export type { StreamEntry } from './streams';

// Live channel: the envelope between server instances (ADR-0040)
export { parseLiveMessage, serializeLiveMessage } from './liveMessage';
export type { LiveMessage } from './liveMessage';

// Key helpers (the lib owns the key/hash scheme)
export { liveChannel, replyCacheKey, REPLY_STREAM_RECORD_TTL_SECONDS } from './keys';
