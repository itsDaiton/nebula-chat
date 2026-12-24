import { useAuth } from '@/modules/auth/hooks/useAuth';
import { ChatEmptyState } from '@/modules/chat/components/ChatEmptyState';
import { ChatMessageList } from '@/modules/chat/components/ChatMessageList';
import { ChatMessageSkeletons } from '@/modules/chat/components/ChatMessageSkeletons';
import { ChatScroller } from '@/modules/chat/components/chat-scroller';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import type { ChatThreadProps } from '@/modules/chat/types/types';
import { Galaxy } from '@/shared/components/Galaxy';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { cn } from '@/shared/utils/cn';

/** What sits above the composer: the empty state, a loading Session's skeleton, or the Messages. */
export const ChatThread = ({
  sessionId,
  isEmpty,
  isOpening,
  isStreaming,
  anchorRef,
  onRegenerate,
}: ChatThreadProps) => {
  const { history, reply } = useChatStreamStore();
  const { isGuest } = useAuth();

  if (isEmpty) {
    return (
      <>
        {!sessionId && <Galaxy className={cn(!isGuest && 'sm:basis-[504px]')} />}
        <ChatEmptyState sessionId={sessionId} />
      </>
    );
  }

  return (
    <ChatScroller anchorRef={anchorRef}>
      <TranscriptColumn className="pt-7 pb-2">
        {isOpening ? (
          <ChatMessageSkeletons />
        ) : (
          <ChatMessageList
            history={history}
            isStreaming={isStreaming}
            isReplyStopped={reply.status === 'stopped'}
            onRegenerate={onRegenerate}
          />
        )}
      </TranscriptColumn>
    </ChatScroller>
  );
};
