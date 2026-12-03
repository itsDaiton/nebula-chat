import { isAppError, toErrorEnvelope } from '@nebula-chat/errors';
import type { ErrorEnvelope } from '@nebula-chat/errors';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { LogAttributes, Logger } from '@nebula-chat/otel';
import type { ReplyStreamWriter } from '@worker/directReplies/directReplyStore';
import { endStream } from '@worker/replies/replyStream';

export type ReplyEnd = {
  stream: ReplyStreamWriter;
  logger: Logger;
  streamId: string;
  label: 'Direct reply' | 'Run';
  event: 'chat.reply.completed' | 'chat.run.completed';
  /** The log attributes as they stand when the line is written, duration included. */
  attributes: () => LogAttributes;
};

export const durationOf = (startMs: number): { ms: number; text: string } => {
  const ms = Date.now() - startMs;
  return { ms, text: `${(ms / 1000).toFixed(1)} s` };
};

/** An AppError speaks for itself, anything else is generic; a caller's own mistake is a `warn`. */
export const describeFailure = (
  error: unknown,
): { envelope: ErrorEnvelope; callerCaused: boolean } => ({
  envelope: toErrorEnvelope(error),
  callerCaused: isAppError(error) && error.status < 500,
});

// `settle` runs between the `error` event and `end`: a Run records its own failure there.
const endWithError = async (
  end: ReplyEnd,
  envelope: ErrorEnvelope,
  settle?: (envelope: ErrorEnvelope) => Promise<void>,
): Promise<void> => {
  try {
    await end.stream.append(end.streamId, { type: 'error', ...envelope });
    await settle?.(envelope);
    await endStream(end.streamId, { type: 'end' }, end.stream);
  } catch (err) {
    // The reply's own failure is already logged; this is the stream it could not be told on.
    logEvent(
      componentLogger(end.logger, 'chat'),
      'warn',
      'chat.stream.end.failed',
      { err },
      `Could not end the ${end.label} after it failed`,
    );
  }
};

/** Logs a failed reply once and ends its stream with the `error` event, then `end`. */
export const failReply = async (
  end: ReplyEnd,
  error: unknown,
  settle?: (envelope: ErrorEnvelope) => Promise<void>,
): Promise<void> => {
  const { envelope, callerCaused } = describeFailure(error);
  logEvent(
    componentLogger(end.logger, 'chat'),
    callerCaused ? 'warn' : 'error',
    end.event,
    { ...end.attributes(), 'nebula.outcome': 'failed', 'error.type': envelope.error, err: error },
    `${end.label} failed · ${envelope.error}`,
  );
  await endWithError(end, envelope, settle);
};

/**
 * Runs `finish` (keeping what the stopped reply produced), then ends its stream as `cancelled`.
 * If `finish` fails the reply fails instead, so the stream still ends.
 */
export const cancelReply = async (
  end: ReplyEnd,
  finish: () => Promise<void>,
  settleFailed?: (envelope: ErrorEnvelope) => Promise<void>,
  detail = '',
): Promise<void> => {
  try {
    await finish();
    await endStream(end.streamId, { type: 'end', reason: 'cancelled' }, end.stream);
    logEvent(
      componentLogger(end.logger, 'chat'),
      'info',
      end.event,
      { ...end.attributes(), 'nebula.outcome': 'cancelled' },
      `${end.label} cancelled by its User${detail}`,
    );
  } catch (error) {
    const { envelope } = describeFailure(error);
    logEvent(
      componentLogger(end.logger, 'chat'),
      'error',
      end.event,
      { ...end.attributes(), 'nebula.outcome': 'failed', 'error.type': envelope.error, err: error },
      `Cancelled ${end.label} failed to finish · ${envelope.error}`,
    );
    await endWithError(end, envelope, settleFailed);
  }
};
