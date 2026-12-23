import { parseErrorEnvelope } from '@nebula-chat/errors';
// eslint-disable-next-line no-restricted-imports -- the one reader of a reply stream
import { readReplyStream } from '@/libs/api/generated/streams/streams';
import type { FollowStreamOptions, ReplyEnd, StreamCursor } from '@/modules/chat/types/types';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { parseSseStream } from '@/modules/chat/streaming/parseSseStream';
import { resources } from '@/resources';

// How long to wait before each reconnect of a dropped reply stream; once they run out, the reply fails.
const RECONNECT_DELAYS_MS = [500, 1_000, 2_000, 4_000, 8_000];

// Stream entry ids are `<ms>-<seq>`, ordered by both parts.
const isAfter = (id: string, lastId: string | undefined): boolean => {
  if (lastId === undefined) return true;
  const [ms = 0, seq = 0] = id.split('-').map(Number);
  const [lastMs = 0, lastSeq = 0] = lastId.split('-').map(Number);
  return ms > lastMs || (ms === lastMs && seq > lastSeq);
};

// Resolves after `ms`, or at once when `signal` aborts.
const wait = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

// A network failure resolves to null, for the caller to reconnect.
const openReplyStream = async (
  streamId: string,
  lastEventId: string | undefined,
  signal: AbortSignal,
): Promise<Response | null> => {
  try {
    // eslint-disable-next-line no-restricted-syntax -- Orval types the body, the mutator returns the Response
    return (await readReplyStream(
      streamId,
      lastEventId === undefined ? undefined : { lastEventId },
      undefined,
      signal,
    )) as unknown as Response;
  } catch {
    return null;
  }
};

// A refusal (4xx) will not change on retry, nor anything once retries run out; a 5xx may be a
// restarting server.
const assertRetryable = async (response: Response, canRetry: boolean): Promise<void> => {
  if (response.status >= 500 && canRetry) return;
  const envelope = parseErrorEnvelope(await response.json().catch(() => null));
  throw new Error(envelope?.message ?? resources.chat.streamError);
};

// Reads one connection's body; null when it closed or dropped before the stream was over.
const readReply = async (
  body: ReadableStream<Uint8Array>,
  cursor: StreamCursor,
  onEvent: FollowStreamOptions['onEvent'],
): Promise<ReplyEnd | null> => {
  try {
    for await (const frame of parseSseStream(body)) {
      if (frame.id !== undefined) {
        // A reconnect resumes after `lastEventId`; anything at or before it is already shown.
        if (!isAfter(frame.id, cursor.lastEventId)) continue;
        cursor.lastEventId = frame.id;
        cursor.retries = 0;
      }
      const end = onEvent(frame);
      if (end) return end;
    }
  } catch {
    // The connection dropped mid-body: the caller reconnects.
  }
  return null;
};

// One connection: its end, or null when it closed or dropped first. A 404 (expired) shows the saved reply.
const readConnection = async (
  { streamId, signal, onEvent, onExpired }: FollowStreamOptions,
  cursor: StreamCursor,
): Promise<ReplyEnd | null> => {
  const response = await openReplyStream(streamId, cursor.lastEventId, signal);
  if (response?.status === 404) {
    await onExpired();
    return IDLE_REPLY;
  }
  if (response && (!response.ok || !response.body)) {
    await assertRetryable(response, cursor.retries < RECONNECT_DELAYS_MS.length);
    return null;
  }
  return response?.body ? readReply(response.body, cursor, onEvent) : null;
};

// Each reconnect is the next call, not a loop turn, so one connection is open at a time.
const followFrom = async (
  options: FollowStreamOptions,
  cursor: StreamCursor,
): Promise<ReplyEnd | null> => {
  // Once aborted, this neither fetches nor reads, so it ends below with null.
  const end = await readConnection(options, cursor);
  if (end || options.signal.aborted) return end;

  // The body closed without `end`, or never opened: the connection dropped mid-reply.
  const delay = RECONNECT_DELAYS_MS[cursor.retries];
  if (delay === undefined) throw new Error(resources.chat.streamError);
  cursor.retries += 1;
  await wait(delay, options.signal);
  return followFrom(options, cursor);
};

// Reconnects after the last event it saw (ADR-0014); an expired stream falls back to the saved reply.
// Null once aborted; throws once retries run out.
export const followStream = (options: FollowStreamOptions) =>
  followFrom(options, { lastEventId: undefined, retries: 0 });
