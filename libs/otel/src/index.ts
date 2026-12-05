// Logger
export { createLogger } from './logger';
export { createServiceLogger } from './serviceLogger';
export type { CreateLoggerOptions, Logger } from './logger';
export type { LevelOverrides, LogLevelChange, LogLevelState } from './levelControl';
export { changeLogLevel } from './changeLogLevel';
export {
  collectLogLevelReports,
  listenForLogLevelChanges,
  LOG_LEVEL_REPORT_TIMEOUT_MS,
  LOG_LEVEL_SERVICES,
  publishLogLevelChange,
} from './logLevelBroadcast';
export { MAX_LOG_LEVEL_TTL_SECONDS } from './logLevelMessages';
export type { LogLevelPubSub, LogLevelReport, LogLevelReports } from './logLevelBroadcast';

// Line conventions: the attribute + event catalogue and the typed writers
export { LOG_COMPONENTS } from './attributes';
export type {
  KnownAttributes,
  LogAttributeKey,
  LogAttributes,
  LogAttributeValues,
  LogComponent,
  LogLevelTarget,
} from './attributes';
export { LOG_EVENTS } from './events';
export type { LogEventName } from './events';
export { logEvent } from './logEvent';
export type { EventLogger } from './logEvent';
export { LOG_LEVELS } from './logLevels';
export type { LogLevel } from './logLevels';
export { bindAttributes } from './bindAttributes';
export { logWithArgs } from './logWithArgs';
export { componentLogger } from './componentLogger';
export { REDACT_CENSOR } from './redaction';
export { scrubSecrets } from './scrubSecrets';

// Process wiring: env validation and graceful exit
export { logLevelOverridesSchema, telemetryEnvShape } from './env';
export type { TelemetryEnv } from './env';
export { createShutdown } from './shutdown';
export type { ShutdownOptions } from './shutdown';

// Tracing
export { initTelemetry, shutdownTelemetry } from './tracing';
export { extractTraceContext, injectTraceContext, withJobSpan, withSpan } from './propagation';
export type { TraceCarrier } from './propagation';
export { SpanKind } from '@opentelemetry/api';
