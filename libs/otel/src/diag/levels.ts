/**
 * The OTel-standard `OTEL_LOG_LEVEL` value set.
 * @see https://opentelemetry.io/docs/languages/js/instrumentation/#diagnostic-logging
 */
export const DIAG_LEVEL_NAMES = [
  'none',
  'error',
  'warn',
  'info',
  'debug',
  'verbose',
  'all',
] as const;

export type DiagLevelName = (typeof DIAG_LEVEL_NAMES)[number];
