import type { DbClient } from '@nebula-chat/db';
import { createDbClient } from '@nebula-chat/db';
import { env } from '@server/env';
import { logger } from '@server/logger';

const { db: dbInstance, pool } = createDbClient({
  connectionString: env.DATABASE_URL,
  // Supabase's session pooler allows 15 by default for server, worker, migrations and both sides of a deploy.
  keptConnections: 4,
  logger,
});

export const db: DbClient = dbInstance;

export const closeDb = (): Promise<void> => pool.end();
