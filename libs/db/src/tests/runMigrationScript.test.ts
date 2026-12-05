import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pool = vi.hoisted(() => ({ end: vi.fn(() => Promise.resolve()) }));
vi.mock('pg', () => ({
  Pool: class {
    end = pool.end;
  },
}));

import { runMigrationScript } from '../runMigrationScript';

let errorOutput: ReturnType<typeof vi.spyOn>;

describe('runMigrationScript', () => {
  beforeEach(() => {
    vi.stubEnv('DATABASE_URL', 'postgres://user:pass@localhost:5432/db');
    errorOutput = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    process.exitCode = undefined;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    pool.end.mockClear();
    process.exitCode = undefined;
  });

  it('hands the pool to the script and closes it after', async () => {
    const run = vi.fn(() => Promise.resolve());

    await runMigrationScript('Migration', run);

    expect(run).toHaveBeenCalledWith(expect.objectContaining({ end: pool.end }));
    expect(pool.end).toHaveBeenCalledOnce();
    expect(process.exitCode).toBeUndefined();
  });

  it('closes the pool, names the script and fails the exit code when it throws', async () => {
    await runMigrationScript('Migration', () => Promise.reject(new Error('boom')));

    expect(pool.end).toHaveBeenCalledOnce();
    expect(errorOutput).toHaveBeenCalledWith('Migration failed.');
    expect(process.exitCode).toBe(1);
  });

  it('fails the exit code without opening a pool when DATABASE_URL is missing', async () => {
    vi.stubEnv('DATABASE_URL', '');
    const run = vi.fn(() => Promise.resolve());

    await runMigrationScript('Baseline', run);

    expect(run).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
