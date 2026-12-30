// Logger
export { createLogger } from './logger';
export { createServiceLogger } from './serviceLogger';
export type { Logger } from './logger';
// Line conventions: the attribute + event catalogue and the typed writers
export type { LogAttributes } from './attributes';
export { logEvent } from './logEvent';
export type { EventLogger } from './logEvent';
export { bindAttributes } from './bindAttributes';
export { logWithArgs } from './logWithArgs';
export { componentLogger } from './componentLogger';
export { REDACT_CENSOR } from './redaction';
export { scrubSecrets } from './scrubSecrets';

// Process wiring: env validation and graceful exit
export { telemetryEnvShape } from './env';
export { createShutdown } from './shutdown';
// Tracing
export { initTelemetry, shutdownTelemetry } from './tracing';
export { injectTraceContext, withJobSpan, withSpan } from './propagation';
export { metrics, SpanKind } from '@opentelemetry/api';
