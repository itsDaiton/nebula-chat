import { context, trace } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import {
  TracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from '@opentelemetry/sdk-trace';
import type { ReadableSpan } from '@opentelemetry/sdk-trace';
import pino from 'pino';
import type { DestinationStream } from 'pino';
import type { LogEventName } from './events';
import { createLogger } from './logger';
import type { CreateLoggerOptions, Logger } from './logger';
import type { LogLevel } from './logLevels';

/** One parsed JSON log line, as a reader of the logs would see it. */
export type LogLine = Record<string, unknown> & { level: number; msg: string };

/** Pino's numeric levels, so assertions read as words. */
export const LEVEL = pino.levels.values as Record<LogLevel, number>;

/**
 * An in-memory Pino destination whose lines are parsed back to objects, so tests assert on emitted JSON, not on which method was called.
 */
export const captureDestination = (): { lines: LogLine[]; destination: DestinationStream } => {
  const lines: LogLine[] = [];
  return {
    lines,
    destination: {
      write: (chunk: string) => {
        lines.push(JSON.parse(chunk) as LogLine);
      },
    },
  };
};

/**
 * A real logger writing parsed lines to memory, at `trace` unless a level or options say otherwise, so nothing is filtered before the assertion sees it.
 */
export const captureLogger = (
  levelOrOptions: string | Partial<CreateLoggerOptions> = 'trace',
): { logger: Logger; lines: LogLine[] } => {
  const options = typeof levelOrOptions === 'string' ? { level: levelOrOptions } : levelOrOptions;
  const { lines, destination } = captureDestination();
  const logger = createLogger({
    serviceName: 'nebula-chat-test',
    level: 'trace',
    destination,
    ...options,
  });
  return { logger, lines };
};

/** The lines stamped with one event name. */
export const eventLines = (lines: LogLine[], event: LogEventName): LogLine[] =>
  lines.filter((line) => line['event.name'] === event);

/** Installs an in-memory tracer and context manager to read back spans; global like the SDK's, so call `stop` when the file is done. */
export const captureSpans = () => {
  const exporter = new InMemorySpanExporter();
  const provider = new TracerProvider({ spanProcessors: [new SimpleSpanProcessor({ exporter })] });
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  trace.setGlobalTracerProvider(provider);
  return {
    spans: (): ReadableSpan[] => exporter.getFinishedSpans(),
    reset: (): void => exporter.reset(),
    stop: async (): Promise<void> => {
      await provider.shutdown();
      trace.disable();
      context.disable();
    },
  };
};

export { memoryPubSub } from './memoryPubSub';
