import { afterConnect } from './connection/connector';
import type { Connect } from './types';

/** The subset of the ioredis client the flags primitive raises and checks flags with. */
export type FlagConnection = {
  set(key: string, value: string, expiryMode: 'EX', ttlSeconds: number): Promise<unknown>;
  exists(key: string): Promise<number>;
};

/** Markers raised with a TTL. Errors propagate: a Redis failure never reads as "lowered". */
export type RedisFlags = {
  /** Raises `key` for `ttlSeconds`; raising it again restarts the TTL. */
  raise(key: string, ttlSeconds: number): Promise<void>;
  /** Whether `key` is raised and its TTL has not yet passed. */
  isRaised(key: string): Promise<boolean>;
};

type CreateFlagsDeps = { connection: FlagConnection; connect: Connect };

export const createFlags = ({ connection, connect }: CreateFlagsDeps): RedisFlags => {
  const run = afterConnect(connect);
  return {
    raise: async (key, ttlSeconds) => {
      await run(() => connection.set(key, '1', 'EX', ttlSeconds));
    },
    isRaised: async (key) => (await run(() => connection.exists(key))) > 0,
  };
};
