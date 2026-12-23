import { ArchiveIcon } from 'lucide-react';
// eslint-disable-next-line no-restricted-syntax -- resting before the new route has rendered would flash the empty state
import { useEffect, useRef } from 'react';
import { useParams } from '@tanstack/react-router';
import { ChatComposer } from '@/modules/chat/components/ChatComposer';
import { ChatEmptyState } from '@/modules/chat/components/ChatEmptyState';
import { ChatMessageList } from '@/modules/chat/components/ChatMessageList';
import { ChatMessageSkeletons } from '@/modules/chat/components/ChatMessageSkeletons';
import { ChatStarters } from '@/modules/chat/components/ChatStarters';
import { useChatStream } from '@/modules/chat/hooks/useChatStream';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useReplyResume } from '@/modules/chat/hooks/useReplyResume';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { useChatSession } from '@/modules/chat/hooks/useChatSession';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { ChatScroller } from '@/modules/chat/components/chat-scroller';
import { scrollToBottom } from '@/modules/chat/utils/scrollUtils';
import { resources } from '@/resources';

const BOX = 'relative flex h-full w-full flex-col overflow-hidden';

export const ChatContainer = () => {
  const { id: sessionId } = useParams({ strict: false });
  const session = useChatSession(sessionId);
  const { history, reply, sessionId: openSessionId, restReply } = useChatStreamStore();
  const { send, resume } = useChatStream();
  useReplyResume({ sessionId, streamId: session.activeStreamId, resume });
  const { selectedModel } = useModel();
  const { replyMode } = useRunMode();
  const scrollRef = useRef<HTMLDivElement>(null);

  const isStreaming = isReplyInFlight(reply);
  const isOpen = openSessionId === sessionId;
  const { isArchived } = session;
  const sendMessage = (content: string) =>
    void send(content, { model: selectedModel, mode: replyMode });
  const regenerate = (prompt: string) =>
    void send(prompt, { model: selectedModel, mode: replyMode, regenerate: true });

  // Resting a new chat's reply before its route has rendered would flash the empty state.
  useEffect(() => {
    if (sessionId) restReply();
  }, [sessionId, reply.status, restReply]);

  useEffect(() => {
    scrollToBottom(scrollRef);
  }, [history.length, isStreaming]);

  const composer = (
    <ChatComposer
      archivedSessionId={isArchived ? sessionId : undefined}
      onSend={sendMessage}
      isLoading={isStreaming}
    />
  );

  if (session.isLoading && !isOpen) {
    return (
      <div className={BOX}>
        <ChatScroller anchorRef={scrollRef}>
          <TranscriptColumn className="pt-7 pb-2">
            <ChatMessageSkeletons />
          </TranscriptColumn>
        </ChatScroller>
        {composer}
      </div>
    );
  }

  if (session.error) {
    return (
      <div className={BOX}>
        <div className="flex h-full items-center justify-center">
          <div className="flex max-w-[400px] flex-col items-center gap-2 text-center">
            <p className="font-medium text-destructive">{resources.sessions.single.error}</p>
            <p className="text-sm text-muted-foreground">{session.error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const isEmpty = history.length === 0;

  // One composer slot in both layouts: remounting it mid-send unsubscribes the allowance footer
  // and cancels the check the send awaits.
  return (
    <div className={BOX}>
      {isArchived && (
        <p
          role="note"
          className="flex shrink-0 items-center gap-2.5 border-b border-border px-4 py-2.5 text-sm"
        >
          <ArchiveIcon className="size-4 text-muted-foreground" />
          {resources.settings.archived.notice}
        </p>
      )}
      {isEmpty ? (
        <div className="flex flex-1 items-end justify-center overflow-y-auto pb-9">
          <ChatEmptyState sessionId={sessionId} />
        </div>
      ) : (
        <ChatScroller anchorRef={scrollRef}>
          <TranscriptColumn className="pt-7 pb-2">
            <ChatMessageList
              history={history}
              isStreaming={isStreaming}
              isReplyStopped={reply.status === 'stopped'}
              onRegenerate={isArchived ? undefined : regenerate}
            />
          </TranscriptColumn>
        </ChatScroller>
      )}
      {composer}
      {isEmpty && (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!sessionId && (
            <TranscriptColumn>
              <ChatStarters />
            </TranscriptColumn>
          )}
        </div>
      )}
    </div>
  );
};
