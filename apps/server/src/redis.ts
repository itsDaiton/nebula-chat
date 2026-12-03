import { createRedis } from '@nebula-chat/redis';
import type { RedisToolkit } from '@nebula-chat/redis';
import { env } from '@server/env';
import { logger } from '@server/logger';

/** The server's single Redis toolkit, mirroring `src/db.ts`. */
export const redis: RedisToolkit = createRedis({ redisUrl: env.REDIS_URL, logger });

export const closeRedis = (): Promise<void> => redis.close();
