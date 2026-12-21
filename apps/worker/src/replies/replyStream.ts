import type { ReplyStreamEvent } from '@nebula-chat/contracts';

/** The reply stream the server relays: a Redis Stream in production. */
export type ReplyStreamWriter = {
  append: (streamId: string, event: ReplyStreamEvent) => Promise<void>;
  /** Gives a stream its TTL once it has its terminal event; Postgres holds the durable reply. */
  expire: (streamId: string) => Promise<void>;
  /** Whether the User asked to stop the reply (the server's cancel flag). */
  isCancelled: (streamId: string) => Promise<boolean>;
  /** Records that the stream has its terminal event, so the server stops naming it in flight. */
  markEnded: (streamId: string) => Promise<void>;
};

/** Appends events one after another, in the order they were queued. */
export const createEventQueue = (stream: ReplyStreamWriter, streamId: string) => {
  let appended: Promise<void> = Promise.resolve();
  return {
    push: (event: ReplyStreamEvent): void => {
      appended = appended.then(() => stream.append(streamId, event));
    },
    /** Resolves once every queued event is appended, or rejects with the first failure. */
    flushed: (): Promise<void> => appended,
    /** Waits for the queue without reporting its failure: the reply is ending and the failure was reported where it was awaited. */
    settled: (): Promise<void> => appended.catch(() => undefined),
  };
};

/** How often a streaming reply checks whether its User asked it to stop. */
const DEFAULT_CANCEL_POLL_MS = 250;

type EndEvent = Extract<ReplyStreamEvent, { type: 'end' }>;

/** Appends the terminal event: marked ended first, so a Session read after `end` never re-attaches. */
export const endStream = async (
  streamId: string,
  end: EndEvent,
  stream: ReplyStreamWriter,
): Promise<void> => {
  await stream.markEnded(streamId);
  await stream.append(streamId, end);
  await stream.expire(streamId);
};

/** Calls `onCancel` once the reply's cancel flag is raised; a check still in flight when watching stops is ignored. */
export const watchForCancel = (
  streamId: string,
  {
    stream,
    cancelPollMs = DEFAULT_CANCEL_POLL_MS,
  }: { stream: ReplyStreamWriter; cancelPollMs?: number | undefined },
  onCancel: () => void,
): (() => void) => {
  let watching = true;
  const check = async (): Promise<void> => {
    // A failed check is not a cancel: the next one tries again.
    const cancelled = await stream.isCancelled(streamId).catch(() => false);
    if (!watching) return;
    if (cancelled) onCancel();
    else schedule();
  };
  const schedule = (): void => {
    timer = setTimeout(() => void check(), cancelPollMs);
  };
  let timer: NodeJS.Timeout | undefined;
  schedule();
  return () => {
    watching = false;
    clearTimeout(timer);
  };
};
