import type { DirectReplyJob, ReplyStreamEvent } from '@nebula-chat/contracts';
import type { Logger } from '@nebula-chat/otel';
import { publishLiveEvent } from '@worker/live/publishLiveEvent';
import type { LivePublisher } from '@worker/live/publishLiveEvent';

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

/** The reply a job writes: its stream, the Session it lands in and the User who reads it. */
export type ReplyIds = Pick<DirectReplyJob, 'streamId' | 'sessionId' | 'userId'>;

/** Where a reply's end is told: its stream, and the Live channel of its User. */
export type ReplyEndDeps = { stream: ReplyStreamWriter; pubsub: LivePublisher; logger: Logger };

/** The least time between two `token` events: each costs Redis commands, and the client paces the text it draws. */
const TOKEN_INTERVAL_MS = 200;

type TokenEvent = Extract<ReplyStreamEvent, { type: 'token' }>;

/** Appends events one after another, in the order they were queued; tokens that wait their turn together go out as one. */
export const createEventQueue = (stream: ReplyStreamWriter, streamId: string) => {
  let appended: Promise<void> = Promise.resolve();
  /** The queued token event that later tokens still join. */
  let gathering: TokenEvent | undefined;
  let nextTokensAtMs = 0;
  let wake = (): void => undefined;

  const append = (step: () => Promise<void>): void => {
    appended = appended.then(step);
    // The reply hears of a failure once it awaits the queue; until then an unheard rejection would exit the worker.
    appended.catch(() => undefined);
  };

  const pause = (ms: number): Promise<void> =>
    new Promise((resolve) => {
      wake = resolve;
      setTimeout(resolve, ms);
    });

  const gather = (first: TokenEvent): void => {
    const tokens = { ...first };
    gathering = tokens;
    append(async () => {
      const waitMs = nextTokensAtMs - performance.now();
      if (gathering === tokens && waitMs > 0) await pause(waitMs);
      if (gathering === tokens) gathering = undefined;
      nextTokensAtMs = performance.now() + TOKEN_INTERVAL_MS;
      return stream.append(streamId, tokens);
    });
  };

  /** Something waits on the gathered tokens, so they go out as soon as the appends before them have. */
  const release = (): void => {
    gathering = undefined;
    wake();
  };

  return {
    push: (event: ReplyStreamEvent): void => {
      if (event.type !== 'token') {
        release();
        append(() => stream.append(streamId, event));
      } else if (gathering) gathering.token += event.token;
      else gather(event);
    },
    /** Resolves once every queued event is appended, or rejects with the first failure. */
    flushed: (): Promise<void> => {
      release();
      return appended;
    },
    /** Waits for the queue without reporting its failure: the reply is ending and the failure was reported where it was awaited. */
    settled: (): Promise<void> => {
      release();
      return appended.catch(() => undefined);
    },
  };
};

/** How often a streaming reply checks whether its User asked it to stop: each check is a Redis command. */
const DEFAULT_CANCEL_POLL_MS = 1_000;

type EndEvent = Extract<ReplyStreamEvent, { type: 'end' }>;

/** Appends the terminal event: marked ended first, so a Session read after `end` never re-attaches. The User's open tabs hear of it last. */
export const endStream = async (
  { streamId, sessionId, userId }: ReplyIds,
  end: EndEvent,
  { stream, pubsub, logger }: ReplyEndDeps,
): Promise<void> => {
  await stream.markEnded(streamId);
  await stream.append(streamId, end);
  await stream.expire(streamId);
  await publishLiveEvent(pubsub, userId, { type: 'reply.changed', sessionId }, logger);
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
