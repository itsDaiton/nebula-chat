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
import { ErrorState } from '@/shared/components/ErrorState';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { scrollToBottom } from '@/modules/chat/utils/scrollUtils';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const BOX = 'relative flex h-full w-full flex-col overflow-hidden';

export const ChatContainer = () => {
  const { id: sessionId } = useParams({ strict: false });
  const session = useChatSession(sessionId);
  const { history, reply, sessionId: openSessionId, restReply } = useChatStreamStore();
  const { send, resume } = useChatStream();
  const { activeStreamId: streamId, activeRunId: runId } = session;
  useReplyResume({ sessionId, streamId, runId, resume });
  const { selectedModel: model, parameters } = useModel();
  const { replyMode: mode } = useRunMode();
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrolledSession = useRef<string>(undefined);

  const isStreaming = isReplyInFlight(reply);
  // Once loaded, the store still holds the Session before for one render: drawing that one again would be wasted.
  const isOpening = sessionId !== undefined && openSessionId !== sessionId;
  const { isArchived } = session;
  const sendMessage = (content: string) => void send(content, { model, parameters, mode });
  const regenerate = (prompt: string) =>
    void send(prompt, { model, parameters, mode, regenerate: true });

  // Resting a new chat's reply before its route has rendered would flash the empty state.
  useEffect(() => {
    if (sessionId) restReply();
  }, [sessionId, reply.status, restReply]);

  // A Session opens at its end; only a Message added while it is open scrolls into view.
  useEffect(() => {
    const isOpened = openSessionId !== scrolledSession.current && !isStreaming;
    scrolledSession.current = openSessionId;
    scrollToBottom(scrollRef, isOpened ? 'instant' : 'smooth');
  }, [openSessionId, history.length, isStreaming]);

  if (session.error) {
    return (
      <div className={BOX}>
        <ErrorState
          title={resources.sessions.single.error}
          error={session.error}
          onRetry={session.retry}
          isRetrying={session.isRetrying}
        />
      </div>
    );
  }

  const isEmpty = history.length === 0 && !isOpening;

  // One composer slot in every layout: remounting it mid-send unsubscribes the allowance footer
  // and cancels the check the send awaits.
  return (
    <div className={cn(BOX, isEmpty && 'overflow-y-auto')}>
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
      {/* As tall as what is above the composer, so the composer sits in the middle; on a phone it stays low. */}
      {isEmpty && (
        <TranscriptColumn className="shrink-0 pb-5 sm:grow sm:basis-0">
          {!sessionId && <ChatStarters />}
        </TranscriptColumn>
      )}
    </div>
  );
};
