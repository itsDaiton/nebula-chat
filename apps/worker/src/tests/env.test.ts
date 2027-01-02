import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// env.ts parses `process.env` when it loads, which is what fails boot.
const boot = async (vars: Record<string, string | undefined>) => {
  vi.resetModules();
  for (const [name, value] of Object.entries(vars)) vi.stubEnv(name, value);
  return (await import('@worker/env.js')).env;
};

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('DATABASE_URL', 'postgresql://test@localhost/test');
  vi.stubEnv('REDIS_URL', 'redis://localhost');
  for (const name of ['OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'MOCK_MODE', 'RENDER']) {
    vi.stubEnv(name, undefined);
  }
});

afterEach(() => vi.unstubAllEnvs());

describe('MOCK_MODE', () => {
  it('is off unless set', async () => {
    expect((await boot({ OPENAI_API_KEY: 'sk-test' })).MOCK_MODE).toBe('off');
  });

  it('boots without a provider key only when every reply is mock', async () => {
    expect((await boot({ MOCK_MODE: 'only' })).MOCK_MODE).toBe('only');
    await expect(boot({ MOCK_MODE: 'admin' })).rejects.toThrow('At least one of');
    await expect(boot({ MOCK_MODE: 'off' })).rejects.toThrow('At least one of');
  });

  it('refuses to boot with only in production, or on Render whatever NODE_ENV says', async () => {
    await expect(boot({ MOCK_MODE: 'only', NODE_ENV: 'production' })).rejects.toThrow(
      'refused in production',
    );
    await expect(boot({ MOCK_MODE: 'only', RENDER: 'true' })).rejects.toThrow(
      'refused in production',
    );
  });

  it('boots production with admin', async () => {
    const env = await boot({
      MOCK_MODE: 'admin',
      NODE_ENV: 'production',
      OPENAI_API_KEY: 'sk-test',
    });
    expect(env.MOCK_MODE).toBe('admin');
  });
});
