import { describe, expect, it } from 'vitest';
import { LOG_LEVEL_SERVICES } from '../logLevelBroadcast';
import { createServiceLogger } from '../serviceLogger';
import { telemetryEnv } from './telemetryEnv';

const env = { ...telemetryEnv({ LOG_LEVEL: 'warn' }), NODE_ENV: 'test' };

describe('createServiceLogger', () => {
  it.each(['server', 'worker'] as const)('names the %s after its log level target', (service) => {
    expect(createServiceLogger(service, env).serviceName).toBe(LOG_LEVEL_SERVICES[service]);
  });

  it('applies the env level to the logger', () => {
    expect(createServiceLogger('server', env).logger.level).toBe('warn');
  });

  it('names the instance by host and pid', () => {
    expect(createServiceLogger('worker', env).instanceId).toMatch(new RegExp(`:${process.pid}$`));
  });
});
