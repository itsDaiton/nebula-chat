import { defineConfig } from 'drizzle-kit';
import { loadDatabaseUrl, migrationsSchema, migrationsTable } from './src/migrationConfig';

// The `db:*` package scripts load the server's `.env` through `dotenvx run` (ADR-0019).

export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: loadDatabaseUrl(),
  },
  migrations: {
    table: migrationsTable,
    schema: migrationsSchema,
  },
});
