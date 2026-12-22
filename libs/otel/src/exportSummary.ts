import type { TelemetryEnv } from './env';
import { logExportEndpoint } from './logExport';

// Where an endpoint points, without the userinfo or path a URL can carry. A bare
// `localhost:4318` parses with the scheme `localhost:` and the origin "null".
const destination = (endpoint: string): string => {
  const origin = URL.canParse(endpoint) ? new URL(endpoint).origin : 'null';
  return origin === 'null' ? 'an endpoint with no http(s) origin' : origin;
};

/** What `initTelemetry` set up, in words; `undefined` when nothing is exported. */
export const exportSummary = (env: TelemetryEnv): string | undefined => {
  const shared = env.OTEL_EXPORTER_OTLP_ENDPOINT;
  const traces = shared && destination(env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ?? shared);
  const logsEndpoint = logExportEndpoint(env);
  const logs = logsEndpoint && destination(logsEndpoint);
  if (traces && logs) {
    return traces === logs
      ? `Exporting traces and logs over OTLP to ${traces}`
      : `Exporting traces over OTLP to ${traces} and logs to ${logs}`;
  }
  if (traces) {
    return `Exporting traces over OTLP to ${traces}; logs stay on stdout until OTEL_LOGS_EXPORTER=otlp`;
  }
  if (logs) {
    return `Exporting logs over OTLP to ${logs}; traces are not exported without OTEL_EXPORTER_OTLP_ENDPOINT`;
  }
  return undefined;
};
