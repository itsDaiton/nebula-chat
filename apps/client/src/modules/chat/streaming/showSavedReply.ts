import type { QueryClient } from '@tanstack/react-query';
import { getListMessagesQueryOptions } from '@/libs/api/generated/messages/messages';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { withReply } from '@/modules/chat/streaming/replyHistory';
import { mapSessionMessages } from '@/modules/chat/utils/mapSessionMessages';

const fetchSavedMessages = async (queryClient: QueryClient, sessionId: string) =>
  mapSessionMessages(
    await queryClient.fetchQuery({ ...getListMessagesQueryOptions({ sessionId }), staleTime: 0 }),
  );

// An expired stream leaves only the persisted reply, so the chat shows the Session's saved Messages.
export const showSavedReply = async (
  queryClient: QueryClient,
  sessionId: string,
  signal: AbortSignal,
) => {
  const saved = await fetchSavedMessages(queryClient, sessionId);
  if (!signal.aborted) useChatStreamStore.getState().setHistory(saved);
};

// The stream carries only the token count; the saved reply knows its Model and cost, so the meta row
// takes them now rather than after a reload, unless another Session is on screen by then.
export const showSavedReplyMeta = async (queryClient: QueryClient, sessionId: string) => {
  const saved = await fetchSavedMessages(queryClient, sessionId);
  const reply = saved.findLast(({ role }) => role === 'assistant');
  const chat = useChatStreamStore.getState();
  if (!reply || chat.sessionId !== sessionId) return;
  const { model, estimatedCostUsd, runId, tokenCount } = reply;
  chat.setHistory((prev) =>
    withReply(prev, (last) => ({
      ...last,
      model,
      estimatedCostUsd,
      runId,
      tokenCount: tokenCount ?? last.tokenCount,
    })),
  );
};
