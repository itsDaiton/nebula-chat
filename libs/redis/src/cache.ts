import type { Redis } from 'ioredis';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';

import { recordCacheHit, recordCacheMiss } from './metrics';

/**
 * The subset of ioredis the cache calls, so tests can use a plain fake and a real `Redis` satisfies it structurally.
 */
export type CacheConnection = Pick<Redis, 'get'> & {
  set(key: string, value: string, expiryMode: 'EX', ttlSeconds: number): Promise<unknown>;
};

/**
 * A single-tier JSON Redis cache, fail-open (ADR-0009): an error degrades a read to a miss and a write to a no-op, logged as a `warn` (`cache.*.failed`).
 */
export type RedisCache = {
  /** Returns the cached value, or `null` on a miss or any Redis error. */
  get<T>(key: string): Promise<T | null>;
  /** Writes a value with a TTL in seconds (default ten minutes). */
  set(key: string, value: unknown, ttlSeconds?: number): Promise<void>;
};

type CreateCacheDeps = {
  connection: CacheConnection;
  logger: Logger;
};

const DEFAULT_TTL_SECONDS = 600;

export const createCache = ({ connection, logger }: CreateCacheDeps): RedisCache => {
  const log = componentLogger(logger, 'redis');

  const get = async <T>(key: string): Promise<T | null> => {
    try {
      const raw = await connection.get(key);
      if (raw === null) {
        recordCacheMiss();
        return null;
      }
      recordCacheHit();
      return JSON.parse(raw) as T;
    } catch (error) {
      logEvent(
        log,
        'warn',
        'cache.read.failed',
        { err: error, 'nebula.cache.key': key },
        'Cache read failed; treating it as a miss',
      );
      recordCacheMiss();
      return null;
    }
  };

  const set = async (
    key: string,
    value: unknown,
    ttlSeconds = DEFAULT_TTL_SECONDS,
  ): Promise<void> => {
    try {
      await connection.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (error) {
      logEvent(
        log,
        'warn',
        'cache.write.failed',
        { err: error, 'nebula.cache.key': key },
        'Cache write failed; continuing without caching',
      );
    }
  };

  return { get, set };
};
