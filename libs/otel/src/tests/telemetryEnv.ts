import type { TelemetryEnv } from '../env';

/** A parsed telemetry env with nothing exported, plus whatever a test sets. */
export const telemetryEnv = (values: Partial<TelemetryEnv> = {}): TelemetryEnv => ({
  LOG_LEVEL: 'info',
  LOG_LEVEL_OVERRIDES: {},
  OTEL_LOG_LEVEL: 'error',
  ...values,
});
