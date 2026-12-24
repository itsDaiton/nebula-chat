import { useSessionRetry } from '@/modules/chat/hooks/useSessionRetry';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';
import { syncRoutedChat } from '@/modules/chat/utils/syncRoutedChat';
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
  syncRoutedChat(sessionId, isSettled ? messages.data : null);
  const { error, isRetrying, retry } = useSessionRetry(sessionId, [detail, messages]);

  return {
    isLoading: hasSession && !isSettled && !error,
    error,
    isRetrying,
    retry,
    // An archived Session reads but takes no sends (the server refuses them).
    isArchived: detail.data?.archived === true,
    // Named once the history is in, so a re-attached reply lands after the saved Messages.
    activeStreamId: isSettled ? (detail.data.activeStreamId ?? null) : null,
  };
};
