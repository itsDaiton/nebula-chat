import { readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { resolve } from 'node:path';
import type { TelemetryEnv } from './env';
import { isLogExportEnabled } from './logExport';
import { createLogger } from './logger';
import type { Logger } from './logger';
import { LOG_LEVEL_SERVICES } from './logLevelBroadcast';

type ServiceLogger = {
  logger: Logger;
  /** The `service.name` on every line, and what level changes target. */
  serviceName: string;
  /** Names this process in log level reports: each Render instance has its own hostname. */
  instanceId: string;
};

// An app always runs from its package directory, so its own `package.json` is the version.
const readVersion = (): string =>
  (JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as { version: string })
    .version;

/** The one way an app builds its process logger, so server and worker stamp the same fields. */
export const createServiceLogger = (
  service: keyof typeof LOG_LEVEL_SERVICES,
  env: TelemetryEnv & { NODE_ENV: string },
): ServiceLogger => {
  const serviceName = LOG_LEVEL_SERVICES[service];
  return {
    serviceName,
    instanceId: `${hostname()}:${process.pid}`,
    logger: createLogger({
      serviceName,
      serviceVersion: readVersion(),
      environment: env.NODE_ENV,
      level: env.LOG_LEVEL,
      levelOverrides: env.LOG_LEVEL_OVERRIDES,
      pretty: env.NODE_ENV === 'development',
      exportLogs: isLogExportEnabled(env),
    }),
  };
};
