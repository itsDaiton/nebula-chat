import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { TelemetryEnv } from './env';
import { isLogExportEnabled } from './logExport';
import { createLogger } from './logger';
import type { Logger } from './logger';

type ServiceLogger = {
  logger: Logger;
  serviceName: string;
};

// An app always runs from its package directory, so its own `package.json` is the version.
const readVersion = (): string =>
  (JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as { version: string })
    .version;

/** The one way an app builds its process logger, so server and worker stamp the same fields. */
export const createServiceLogger = (
  service: 'server' | 'worker',
  env: TelemetryEnv & { NODE_ENV: string },
): ServiceLogger => {
  const serviceName = `nebula-chat-${service}`;
  return {
    serviceName,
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
