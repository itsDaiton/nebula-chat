import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import type { UseReplyResumeOptions } from '@/modules/chat/types/types';

/** Re-attaches a Session opened mid-reply to that reply, once its history is in the thread. */
export const useReplyResume = ({ sessionId, streamId, runId, resume }: UseReplyResumeOptions) => {
  const openSessionId = useChatStreamStore((state) => state.sessionId);

  // Guarded render-time sync (no effect): `resume` ignores a stream it is already following.
  if (sessionId && streamId && openSessionId === sessionId) {
    // Deferred: it writes the chat store, which this component subscribes to.
    queueMicrotask(() => void resume({ sessionId, streamId, runId }));
  }
};
