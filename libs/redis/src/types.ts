import type { Logger } from '@nebula-chat/otel';

/** Opens the main connection if it has never connected (the manager's shared `connect`). */
export type Connect = () => Promise<void>;

export type RedisConfig = {
  /** Redis connection string */
  redisUrl: string;
  /**
   * Injected `@nebula-chat/otel` logger, used via a `nebula.component: redis` child so `LOG_LEVEL_OVERRIDES=redis=…` applies; pass one with no component bound.
   */
  logger: Logger;
};
