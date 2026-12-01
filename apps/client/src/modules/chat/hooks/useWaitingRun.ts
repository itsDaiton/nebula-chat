import { useQueryClient } from '@tanstack/react-query';
import { useCancelReplyStream } from '@/libs/api/generated/streams/streams';
import { useWaitingRunState } from '@/modules/chat/hooks/useWaitingRunState';
import { invalidateRun, invalidateSession } from '@/modules/chat/streaming/invalidations';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';

/** The open Session's Run waiting on its Clarifying question, and the cancel that ends the wait. */
export const useWaitingRun = () => {
  const queryClient = useQueryClient();
  const { sessionId, waitingRun } = useWaitingRunState();
  const { mutate, isPending } = useCancelReplyStream();

  const cancel = () => {
    if (!waitingRun?.streamId || !sessionId) return;
    const { id: runId, streamId } = waitingRun;
    mutate(
      { streamId },
      {
        onSuccess: () => {
          useChatStreamStore.setState({ cancelledRunId: runId });
          invalidateSession(queryClient, sessionId);
          invalidateRun(queryClient, runId);
        },
      },
    );
  };

  return { waitingRun, cancel, isCancelling: isPending };
};
