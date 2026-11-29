import { afterEach, describe, expect, it } from 'vitest';
import { envSchema } from '@server/env';
import { fillEnvPlaceholders } from '@server/env/placeholders';

const saved = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in saved)) delete process.env[key];
  }
  Object.assign(process.env, saved);
});

describe('fillEnvPlaceholders', () => {
  it('fills what the schema requires, so a bare environment parses', () => {
    const bare = {};
    for (const key of ['DATABASE_URL', 'REDIS_URL', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL']) {
      delete process.env[key];
    }
    delete process.env['RESEND_API_KEY'];
    delete process.env['EMAIL_FROM'];

    fillEnvPlaceholders();

    expect(envSchema.safeParse({ ...bare, ...process.env }).success).toBe(true);
  });

  it('leaves a value that is already set', () => {
    process.env['REDIS_URL'] = 'redis://real:6379';

    fillEnvPlaceholders();

    expect(process.env['REDIS_URL']).toBe('redis://real:6379');
  });
});
