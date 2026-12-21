import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** The open Session's Run waiting on its Clarifying question, or null. */
export const useWaitingRun = () => {
  const { data } = useSessionDetail(useChatStreamStore((chat) => chat.sessionId));
  const waitingRun = data?.waitingRun ?? null;
  // A reply in flight is the answer's: the Session read still names the Run until it refetches.
  const isHidden = useChatStreamStore(
    ({ reply, cancelledRunId }) => isReplyInFlight(reply) || cancelledRunId === waitingRun?.id,
  );

  return isHidden ? null : waitingRun;
};
