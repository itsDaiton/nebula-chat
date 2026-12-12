import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** The open Session's Run waiting on its Clarifying question, or null; read-only, so cheap for any caller. */
export const useWaitingRunState = () => {
  const sessionId = useChatStreamStore((chat) => chat.sessionId);
  const { data } = useSessionDetail(sessionId);
  // A reply in flight is the answer's: the Session read still names the Run until it refetches.
  const isHidden = useChatStreamStore(
    ({ reply, cancelledRunId }) =>
      isReplyInFlight(reply) || cancelledRunId === data?.waitingRun?.id,
  );

  return { sessionId, waitingRun: isHidden ? null : (data?.waitingRun ?? null) };
};
