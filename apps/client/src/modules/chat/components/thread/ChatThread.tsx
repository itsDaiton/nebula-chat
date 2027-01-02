import { EmptyState } from '@/modules/chat/components/thread/EmptyState';
import { MessageList } from '@/modules/chat/components/thread/MessageList';
import { MessageSkeletons } from '@/modules/chat/components/thread/MessageSkeletons';
import { ChatScroller } from '@/modules/chat/components/thread/ChatScroller';
import { useChatStreamStore } from '@/modules/chat/stores/stream';
import type { ChatThreadProps } from '@/modules/chat/types/types';
import { drawOlderNearTop } from '@/modules/chat/utils/drawOlderNearTop';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';

/** What sits above the composer: the empty state, a loading Session's skeleton, or the Messages. */
export const ChatThread = ({
  sessionId,
  isEmpty,
  isOpening,
  isStreaming,
  anchorRef,
  onRegenerate,
}: ChatThreadProps) => {
  const { history, firstDrawn, reply } = useChatStreamStore();

  if (isEmpty) {
    return (
      <div className="flex grow basis-0 flex-col justify-end">
        <EmptyState sessionId={sessionId} />
      </div>
    );
  }

  return (
    <ChatScroller anchorRef={anchorRef}>
      <TranscriptColumn className="pt-7 pb-2">
        {isOpening ? (
          <MessageSkeletons />
        ) : (
          <>
            {firstDrawn > 0 && <div key={firstDrawn} ref={drawOlderNearTop} hidden />}
            <MessageList
              history={history.slice(firstDrawn)}
              isStreaming={isStreaming}
              isReplyStopped={reply.status === 'stopped'}
              onRegenerate={onRegenerate}
            />
          </>
        )}
      </TranscriptColumn>
    </ChatScroller>
  );
};
