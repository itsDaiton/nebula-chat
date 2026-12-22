import { cancelReplyStream } from '@/libs/api/generated/streams/streams';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';

// One reply is read at a time, so a new one ends the last; a new chat's outlives the page that sent it.
let controller = new AbortController();

export const beginReply = (): AbortSignal => {
  controller.abort();
  controller = new AbortController();
  return controller.signal;
};

/** False once a newer reply took over from the reader holding `signal`. */
export const isLatestReader = (signal: AbortSignal): boolean => signal === controller.signal;

export const cancelReply = async (streamId: string) => {
  try {
    await cancelReplyStream(streamId);
  } catch {
    // The server never heard it, so no `end` is coming for it: its reader stops instead, and settles the reply.
    controller.abort();
  }
};

/** The stop button: the worker ends the stream as `cancelled`; a send that has not named its stream cancels once it does. */
export const stopReply = async () => {
  const { reply, streamId, requestStop } = useChatStreamStore.getState();
  if (reply.status === 'sending') requestStop();
  if (reply.status === 'streaming' && streamId) await cancelReply(streamId);
};
