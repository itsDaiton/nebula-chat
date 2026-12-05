import { Pool } from 'pg';
import { loadDatabaseUrl } from './migrationConfig';

/** Runs one migration script on a single-connection pool, always closes it, and sets a failing exit code with the error printed. */
export const runMigrationScript = async (
  label: string,
  run: (pool: Pool) => Promise<void>,
): Promise<void> => {
  try {
    const pool = new Pool({ connectionString: loadDatabaseUrl(), max: 1 });
    try {
      await run(pool);
    } finally {
      await pool.end();
    }
  } catch (error: unknown) {
    console.error(`${label} failed.`);
    console.error(error);
    process.exitCode = 1;
  }
};
