import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { findLastModel } from '@/modules/chat/utils/findLastModel';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/utils/replyState';
import { useInspectorStore } from '@/modules/inspector/stores/useInspectorStore';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';

// Loads the routed session into the chat. Its messages come from the message
// list narrowed to it, oldest first.
export const useChatSession = (sessionId: string | undefined) => {
  const hasSession = Boolean(sessionId);

  const detail = useSessionDetail(sessionId);
  const messages = useSessionMessages(sessionId, mapSessionMessages);

  // A refetch in flight means the cached messages are stale (a stream just ended).
  const isSettled = detail.isSuccess && messages.isSuccess && !messages.isFetching;

  // Guarded render-time sync (no effect): the chat history follows the route.
  // Deferred: a store write during render warns about updating subscribers mid-render.
  const chat = useChatStreamStore.getState();
  if (!sessionId) {
    if (!isReplyInFlight(chat.reply) && chat.sessionId !== undefined) {
      queueMicrotask(() => {
        useChatStreamStore.setState({ history: [], sessionId: undefined, reply: IDLE_REPLY });
        useInspectorStore.getState().restoreRun(null);
        // The Run toggle chose the last new chat's Reply mode; a new chat starts Direct.
        useMessageStore.getState().resetRunMode();
      });
    }
  } else if (isSettled && chat.sessionId !== sessionId) {
    const history = messages.data;
    queueMicrotask(() => {
      // A reply still in flight keeps its state; only a finished one's stopped or failed note goes.
      useChatStreamStore.setState(({ reply }) => ({
        history,
        sessionId,
        reply: isReplyInFlight(reply) ? reply : IDLE_REPLY,
      }));
      // The Run view opens on the Session's newest Run, never one picked in another Session.
      const newestRun = history.findLast(
        (message) => message.role === 'assistant' && message.runId,
      );
      useInspectorStore.getState().restoreRun(newestRun?.runId ?? null);
      // Only on opening a Session, so a later pick or refetch never resets the composer.
      const lastModel = findLastModel(history);
      if (lastModel) {
        useModelStore.setState({ selectedModel: lastModel });
      }
    });
  }

  return {
    isLoading: hasSession && !isSettled && !detail.error && !messages.error,
    error: detail.error ?? messages.error,
    // An archived Session reads but takes no sends (the server refuses them).
    isArchived: detail.data?.archived === true,
    // Named once the history is in, so a re-attached reply lands after the saved Messages.
    activeStreamId: isSettled ? (detail.data?.activeStreamId ?? null) : null,
  };
};
