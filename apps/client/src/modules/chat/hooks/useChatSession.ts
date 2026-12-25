import { useSessionRetry } from '@/modules/chat/hooks/useSessionRetry';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';
import { syncRoutedChat } from '@/modules/chat/utils/syncRoutedChat';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';

const NO_REPLY = { activeStreamId: null, activeRunId: null };

// Loads the routed session into the chat. Its messages come from the message
// list narrowed to it, oldest first.
export const useChatSession = (sessionId: string | undefined) => {
  const hasSession = Boolean(sessionId);

  const detail = useSessionDetail(sessionId);
  const messages = useSessionMessages(sessionId, mapSessionMessages);

  // A refetch in flight means the cached messages are stale (a stream just ended).
  const isSettled = detail.isSuccess && messages.isSuccess && !messages.isFetching;

  // Guarded render-time sync (no effect): the chat history follows the route.
  syncRoutedChat(sessionId, isSettled ? messages.data : null);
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
