import { diag, DiagLogLevel } from '@opentelemetry/api';
import type { DiagLogger } from '@opentelemetry/api';
import type pino from 'pino';
import type { DiagLevelName } from './levels';
import { bindAttributes } from '../logging/bindAttributes';
import { componentLogger } from '../logging/component';
import type { Logger } from '../logging/logger';
import { logWithArgs } from '../logging/withArgs';

const DIAG_LEVELS: Record<DiagLevelName, DiagLogLevel> = {
  none: DiagLogLevel.NONE,
  error: DiagLogLevel.ERROR,
  warn: DiagLogLevel.WARN,
  info: DiagLogLevel.INFO,
  debug: DiagLogLevel.DEBUG,
  verbose: DiagLogLevel.VERBOSE,
  all: DiagLogLevel.ALL,
};

const isDiagLevelName = (value: string): value is DiagLevelName => value in DIAG_LEVELS;

/** Maps an `OTEL_LOG_LEVEL` string to a `DiagLogLevel`, case-insensitively; unknown or absent is `ERROR`, not `NONE`, so a broken exporter isn't invisible. */
export const resolveDiagLevel = (raw?: string): DiagLogLevel => {
  const name = raw?.trim().toLowerCase();
  return name !== undefined && isDiagLevelName(name) ? DIAG_LEVELS[name] : DiagLogLevel.ERROR;
};

/**
 * Lowest Pino level the diag child must allow for a `DiagLogLevel`: Pino filters independently, so the parent's `LOG_LEVEL`
 * would swallow `debug`/`verbose` diagnostics whatever `OTEL_LOG_LEVEL` says.
 */
const childLevelFor = (level: DiagLogLevel): pino.Level | 'silent' => {
  if (level >= DiagLogLevel.VERBOSE) return 'trace';
  if (level >= DiagLogLevel.DEBUG) return 'debug';
  if (level >= DiagLogLevel.INFO) return 'info';
  if (level >= DiagLogLevel.WARN) return 'warn';
  if (level >= DiagLogLevel.ERROR) return 'error';
  return 'silent';
};

/**
 * Routes OTel's internal diagnostics into the Pino logger, stamped `otel.diag.log` from `nebula.component: otel` (not `DiagConsoleLogger`, which bypasses logging).
 * Call it after the `NodeSDK` constructor, which installs its own console logger when `OTEL_LOG_LEVEL` is set.
 */
export const attachDiagLogger = (logger: Logger, raw?: string): void => {
  const logLevel = resolveDiagLevel(raw);
  // The child carries its own level so `OTEL_LOG_LEVEL` works independently of `LOG_LEVEL` (see childLevelFor).
  const diagLog = bindAttributes(componentLogger(logger, 'otel'), {
    'event.name': 'otel.diag.log',
  }).child({}, { level: childLevelFor(logLevel) });

  const adapter: DiagLogger = {
    error: (message, ...args) => logWithArgs(diagLog, 'error', message, args),
    warn: (message, ...args) => logWithArgs(diagLog, 'warn', message, args),
    info: (message, ...args) => logWithArgs(diagLog, 'info', message, args),
    debug: (message, ...args) => logWithArgs(diagLog, 'debug', message, args),
    verbose: (message, ...args) => logWithArgs(diagLog, 'trace', message, args),
  };

  // `suppressOverrideMessage`: the NodeSDK constructor usually registered a logger already, and without the flag the API announces the override as a raw console stack trace.
  diag.setLogger(adapter, {
    logLevel,
    suppressOverrideMessage: true,
  });
};
