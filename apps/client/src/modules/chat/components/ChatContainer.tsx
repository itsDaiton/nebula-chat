import { ArchiveIcon } from 'lucide-react';
// eslint-disable-next-line no-restricted-syntax -- resting before the new route has rendered would flash the empty state
import { useEffect, useRef } from 'react';
import { useParams } from '@tanstack/react-router';
import { ChatComposer } from '@/modules/chat/components/ChatComposer';
import { ChatStarters } from '@/modules/chat/components/ChatStarters';
import { ChatThread } from '@/modules/chat/components/ChatThread';
import { useChatStream } from '@/modules/chat/hooks/useChatStream';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useReplyResume } from '@/modules/chat/hooks/useReplyResume';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { useChatSession } from '@/modules/chat/hooks/useChatSession';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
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
  const isOpening = session.isLoading && openSessionId !== sessionId;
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
  }, [openSessionId, history.length, isStreaming]);

  if (session.error) {
    return (
      <div className={BOX}>
        <div className="flex h-full items-center justify-center">
          <div className="flex max-w-[400px] flex-col items-center gap-2 text-center">
            <p className="font-medium text-destructive">{resources.sessions.single.error}</p>
            <p className="text-base text-muted-foreground">{session.error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const isEmpty = history.length === 0 && !isOpening;

  // One composer slot in every layout: remounting it mid-send unsubscribes the allowance footer
  // and cancels the check the send awaits.
  return (
    <div className={BOX}>
      {isArchived && (
        <p
          role="note"
          className="flex shrink-0 items-center gap-2.5 border-b border-border px-4 py-2.5 text-base"
        >
          <ArchiveIcon className="size-4 text-muted-foreground" />
          {resources.settings.archived.notice}
        </p>
      )}
      <ChatThread
        sessionId={sessionId}
        isEmpty={isEmpty}
        isOpening={isOpening}
        isStreaming={isStreaming}
        anchorRef={scrollRef}
        onRegenerate={isArchived ? undefined : regenerate}
      />
      <ChatComposer
        archivedSessionId={isArchived ? sessionId : undefined}
        onSend={isOpening ? null : sendMessage}
        isLoading={isStreaming}
      />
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
