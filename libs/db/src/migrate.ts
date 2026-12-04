import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { migrationsFolder, migrationsSchema, migrationsTable } from './migrationConfig.js';
import { runMigrationScript } from './runMigrationScript.js';

/**
 * Applies pending migrations directly, replacing `drizzle-kit migrate`, which exits 1 without printing the underlying Postgres error.
 */
void runMigrationScript('Migration', async (pool) => {
  await migrate(drizzle(pool), { migrationsFolder, migrationsTable, migrationsSchema });
  console.log('Migrations up to date.');
});
