// Logger
export { createLogger } from './logging/logger';
export { createServiceLogger } from './logging/service';
export type { Logger } from './logging/logger';
// Line conventions: the attribute + event catalogue and the typed writers
export type { LogAttributes } from './logging/attributes';
export { logEvent } from './logging/event';
export type { EventLogger } from './logging/event';
export { bindAttributes } from './logging/bindAttributes';
export { logWithArgs } from './logging/withArgs';
export { componentLogger } from './logging/component';
export { REDACT_CENSOR } from './redact/paths';
export { scrubSecrets } from './redact/scrubSecrets';

// Process wiring: env validation and graceful exit
export { telemetryEnvShape } from './env';
export { createShutdown } from './shutdown';
// Tracing
export { initTelemetry, shutdownTelemetry } from './tracing/setup';
export { injectTraceContext, withJobSpan, withSpan } from './tracing/propagation';
export { metrics, SpanKind } from '@opentelemetry/api';
