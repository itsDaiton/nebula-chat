import { causeChain, isAppError, toErrorEnvelope } from '@nebula-chat/errors';
import type { ErrorEnvelope } from '@nebula-chat/errors';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { LogAttributes, Logger } from '@nebula-chat/otel';
import { scrubError } from '@worker/modelCalls/scrubError';
import type { KeyResolver } from '@worker/ownKeys/keyResolver';
import { createEventQueue, endStream, watchForCancel } from '@worker/replies/replyStream';
import type { ReplyStreamWriter } from '@worker/replies/replyStream';

/** What one kind of reply adds to the shared lifecycle. */
export type ReplySpec = {
  stream: ReplyStreamWriter;
  logger: Logger;
  streamId: string;
  keys: KeyResolver;
  cancelPollMs?: number | undefined;
  label: 'Direct reply' | 'Run';
  event: 'chat.reply.completed' | 'chat.run.completed';
  /** Read when a line is written, so it carries what is known by then. */
  attributes: () => LogAttributes;
  /** What the summary line says after the outcome, such as the tokens used. */
  detail: () => string;
  /** Saves what a stopped reply had produced. */
  keepPartial: () => Promise<void>;
  /** Runs between the `error` event and `end`. */
  recordFailure?: (envelope: ErrorEnvelope) => Promise<void>;
  /** A failed attempt with tries left leaves its stream open and rethrows. */
  canRetry?: boolean;
};

export type ReplyContext = {
  events: ReturnType<typeof createEventQueue>;
  signal: AbortSignal;
  /** Throws once the User has asked to stop the reply. */
  checkCancelled: () => Promise<void>;
  /** Aborts `signal` when the User stops the reply, or time runs out, while `work` runs; a later stop is too late. */
  cancellable: <T>(work: () => Promise<T>, timeoutMs?: number) => Promise<T>;
  /** Ends the stream, then writes the summary line. */
  complete: (
    outcome: 'completed' | 'partial',
    text: string,
    extra?: LogAttributes,
  ) => Promise<void>;
};

/** The graph wraps a node's error; the app error inside it is the one that speaks for itself. */
export const findAppError = (error: unknown) => causeChain(error).find(isAppError);

/** Runs `produce` and ends its reply exactly once, whether it completes, fails or is stopped. */
export const executeReply = async (
  spec: ReplySpec,
  produce: (context: ReplyContext) => Promise<void>,
): Promise<void> => {
  const { stream, streamId, label } = spec;
  const startMs = Date.now();
  const controller = new AbortController();
  const { signal } = controller;
  const timeout = new Error(`The ${label} took too long`);
  const events = createEventQueue(stream, streamId);
  const logger = componentLogger(spec.logger, 'chat');
  const attributes = (
    outcome: LogAttributes['nebula.outcome'],
    extra?: LogAttributes,
  ): LogAttributes => ({
    ...spec.attributes(),
    'nebula.duration_ms': Date.now() - startMs,
    'nebula.outcome': outcome,
    ...extra,
  });

  const complete: ReplyContext['complete'] = async (outcome, text, extra) => {
    await endStream(streamId, { type: 'end' }, stream);
    const seconds = ((Date.now() - startMs) / 1000).toFixed(1);
    const line = `${label} ${text} · ${spec.detail()} · ${seconds} s`;
    logEvent(logger, 'info', spec.event, attributes(outcome, extra), line);
  };

  const cancel = async (): Promise<void> => {
    await spec.keepPartial();
    await endStream(streamId, { type: 'end', reason: 'cancelled' }, stream);
    const line = `${label} cancelled by its User · ${spec.detail()}`;
    logEvent(logger, 'info', spec.event, attributes('cancelled'), line);
  };

  const describe = (error: unknown) => {
    const appError = findAppError(error);
    const err = appError ?? error;
    const envelope = toErrorEnvelope(err);
    return {
      envelope,
      text: `${label} failed · ${envelope.error}`,
      callerCaused: appError !== undefined && appError.status < 500,
      attributes: attributes('failed', { 'error.type': envelope.error, err }),
    };
  };

  const fail = async (error: unknown): Promise<void> => {
    const { envelope, text, callerCaused, attributes: failed } = describe(error);
    logEvent(logger, callerCaused ? 'warn' : 'error', spec.event, failed, text);
    try {
      try {
        await stream.append(streamId, { type: 'error', ...envelope });
        await spec.recordFailure?.(envelope);
      } finally {
        await endStream(streamId, { type: 'end' }, stream);
      }
    } catch (err) {
      // The reply's own failure is already logged; this is the stream or record it could not be told on.
      const unended = `Could not end the ${label} after it failed`;
      logEvent(logger, 'warn', 'chat.stream.end.failed', { err }, unended);
    }
  };

  try {
    await produce({
      events,
      signal,
      complete,
      checkCancelled: async () => {
        if (!signal.aborted && (await stream.isCancelled(streamId))) controller.abort();
        signal.throwIfAborted();
      },
      cancellable: async (work, timeoutMs) => {
        const stopWatching = watchForCancel(streamId, spec, () => controller.abort());
        const timer = timeoutMs && setTimeout(() => controller.abort(timeout), timeoutMs);
        try {
          return await work();
        } finally {
          stopWatching();
          clearTimeout(timer);
        }
      },
    });
  } catch (error) {
    scrubError(error, spec.keys);
    // Tokens still queued go out first, or `end` would overtake them and the relay would drop them.
    await events.settled();
    if (signal.aborted && signal.reason !== timeout) return cancel().catch(fail);
    const { text, callerCaused, attributes: failed } = describe(error);
    // A caller's mistake or a timeout would only repeat.
    if (!spec.canRetry || callerCaused || signal.reason === timeout) return fail(error);
    const retrying = `${text}; the job will resume it from its checkpoint`;
    logEvent(logger, 'warn', 'chat.run.retrying', failed, retrying);
    throw error;
  }
};
