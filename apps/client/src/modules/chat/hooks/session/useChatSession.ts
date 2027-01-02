import { useSessionRetry } from '@/modules/chat/hooks/session/useSessionRetry';
import { useChatStreamStore } from '@/modules/chat/stores/stream';
import { mapSessionMessages } from '@/modules/chat/utils/session/mapMessages';
import { syncRoutedChat } from '@/modules/chat/utils/session/syncRouted';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';

const NO_REPLY = { activeStreamId: null, activeRunId: null };

// Loads the routed session into the chat. Its messages come from the message
// list narrowed to it, oldest first.
export const useChatSession = (sessionId: string | undefined) => {
  const hasSession = Boolean(sessionId);

  const detail = useSessionDetail(sessionId);
  const messages = useSessionMessages(sessionId, mapSessionMessages);

  // Opening waits for a fresh Session, whose Parameters go to the composer; once open, a refetch leaves the composer alone.
  const isOpen = useChatStreamStore((chat) => chat.sessionId === sessionId);
  const isDetailReady = detail.isSuccess && (isOpen || !detail.isFetching);
  // A refetch in flight means the cached messages are stale (a stream just ended).
  const isSettled = isDetailReady && messages.isSuccess && !messages.isFetching;

  // Guarded render-time sync (no effect): the chat history follows the route, and what other tabs add to it.
  syncRoutedChat(
    sessionId,
    isSettled ? { history: messages.data, parameters: detail.data.parameters } : null,
  );
  const { error, isRetrying, retry } = useSessionRetry(sessionId, [detail, messages]);

  // Named once the history is in, so a re-attached reply lands after the saved Messages.
  const { activeStreamId, activeRunId } = isSettled ? detail.data : NO_REPLY;

  return {
    isLoading: hasSession && !isSettled && !error,
    error,
    isRetrying,
    retry,
    // An archived Session reads but takes no sends (the server refuses them).
    isArchived: detail.data?.archived === true,
    activeStreamId,
    activeRunId,
  };
};
