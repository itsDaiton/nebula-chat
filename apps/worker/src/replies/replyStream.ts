import type { ReplyStreamEvent } from '@nebula-chat/contracts';
import type { ReplyStreamWriter } from '@worker/directReplies/directReplyStore';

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

/** Aborts `controller` once the reply's cancel flag is raised; call the returned function to stop watching. */
export const watchForCancel = (
  streamId: string,
  {
    stream,
    cancelPollMs = DEFAULT_CANCEL_POLL_MS,
  }: { stream: ReplyStreamWriter; cancelPollMs?: number | undefined },
  controller: AbortController,
): (() => void) => {
  let checking = false;
  const check = async (): Promise<void> => {
    checking = true;
    try {
      if (await stream.isCancelled(streamId)) controller.abort();
    } catch {
      // A failed check is not a cancel: the reply carries on, and the next check tries again.
    } finally {
      checking = false;
    }
  };
  const timer = setInterval(() => {
    if (!checking) void check();
  }, cancelPollMs);
  return () => clearInterval(timer);
};
