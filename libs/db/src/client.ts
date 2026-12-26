import { drizzle } from 'drizzle-orm/node-postgres';
import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import type { Pool } from 'pg';
import { CheckedPool } from './checkedPool.js';
import * as schema from './schema.js';

export type DbConfig = {
  connectionString: string;
  maxConnections?: number;
  /** How many connections stay open across a pause; the others close after 10 idle seconds. Unset = none. */
  keptConnections?: number;
  /**
   * Injected `@nebula-chat/otel` logger. The lib logs exclusively through this,
   * never through `console` or a consumer's own logger.
   */
  logger: Logger;
};

export const createDbClient = (config: DbConfig) => {
  const keptConnections = config.keptConnections ?? 0;
  const pool: Pool = new CheckedPool({
    connectionString: config.connectionString,
    max: config.maxConnections ?? 10,
    min: keptConnections,
    // A NAT forgets a connection that is silent for minutes; probes keep it alive through a longer pause.
    keepAlive: keptConnections > 0,
    keepAliveInitialDelayMillis: 60_000,
  });

  // pg re-emits an idle client's error (restart, failover, `pg_terminate_backend`) on the
  // pool, and an unhandled 'error' exits the process. The pool has already dropped that client.
  pool.on('error', (err) => {
    // pg-pool tacks the dead Client onto the error; serialized, that is kilobytes of socket state.
    delete (err as Error & { client?: unknown }).client;
    logEvent(
      config.logger,
      'error',
      'db.connection.failed',
      { err },
      'Idle Postgres connection failed; the pool replaces it on the next query',
    );
  });

  const db = drizzle(pool, { schema });
  return { db, pool };
};

export type DbClient = ReturnType<typeof createDbClient>['db'];

// Extract the transaction client type from the transaction method signature
export type DbTransaction = Parameters<Parameters<DbClient['transaction']>[0]>[0];
