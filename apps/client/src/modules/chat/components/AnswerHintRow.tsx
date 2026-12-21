import { useQueryClient } from '@tanstack/react-query';
import { CornerDownLeftIcon, XIcon } from 'lucide-react';
import { useCancelReplyStream } from '@/libs/api/generated/streams/streams';
import { useWaitingRun } from '@/modules/chat/hooks/useWaitingRun';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { invalidateRun, invalidateSession } from '@/modules/chat/streaming/invalidations';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { clarify } = resources.chat;

/** Above the composer while a Run waits: the next message is its answer, or the Run is cancelled. */
export const AnswerHintRow = () => {
  const queryClient = useQueryClient();
  const sessionId = useChatStreamStore((chat) => chat.sessionId);
  const waitingRun = useWaitingRun();
  const { mutate, isPending } = useCancelReplyStream();
  if (!waitingRun || !sessionId) return null;

  const { id: runId, streamId } = waitingRun;
  const onSuccess = () => {
    useChatStreamStore.getState().markRunCancelled(runId);
    invalidateSession(queryClient, sessionId);
    invalidateRun(queryClient, runId);
  };

  return (
    <div className="flex items-center gap-2 px-1.5 pb-2 text-[12.5px] text-muted-foreground">
      <CornerDownLeftIcon className="size-3.5 shrink-0" />
      <span className="flex-1">{clarify.answerHint}</span>
      {streamId && (
        <Button
          variant="ghost"
          size="xs"
          className="text-foreground-secondary"
          loading={isPending}
          onClick={() => mutate({ streamId }, { onSuccess })}
        >
          <XIcon />
          {isPending ? clarify.cancelling : clarify.cancel}
        </Button>
      )}
    </div>
  );
};
