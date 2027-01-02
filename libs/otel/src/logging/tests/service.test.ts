import { describe, expect, it } from 'vitest';
import { createServiceLogger } from '../service';
import { telemetryEnv } from '../../tests/telemetryEnv';

const env = { ...telemetryEnv({ LOG_LEVEL: 'warn' }), NODE_ENV: 'test' };

describe('createServiceLogger', () => {
  it.each([
    ['server', 'nebula-chat-server'],
    ['worker', 'nebula-chat-worker'],
  ] as const)('names the %s', (service, name) => {
    expect(createServiceLogger(service, env).serviceName).toBe(name);
  });

  it('applies the env level to the logger', () => {
    expect(createServiceLogger('server', env).logger.level).toBe('warn');
  });
});
