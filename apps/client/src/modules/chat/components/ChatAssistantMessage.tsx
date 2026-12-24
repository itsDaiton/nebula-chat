import { ClarifyingQuestionNote } from '@/modules/chat/components/ClarifyingQuestionNote';
import { MessageMetaRow } from '@/modules/chat/components/MessageMetaRow';
import { PartialAnswerNotice } from '@/modules/chat/components/PartialAnswerNotice';
import { RunCard } from '@/modules/chat/components/RunCard';
import { useWaitingRun } from '@/modules/chat/hooks/useWaitingRun';
import type { ChatMessageProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { MarkdownContent } from '@/modules/chat/components/markdown-content';

export const ChatAssistantMessage = ({ message, onRegenerate, isStreaming }: ChatMessageProps) => {
  const waitingRun = useWaitingRun();

  // The Clarifying question its Run still waits on: there is no answer yet to copy.
  if (waitingRun && waitingRun.id === message.runId) {
    return (
      <div className="group/message mb-[26px]">
        <RunCard runId={waitingRun.id} stepsDone={waitingRun.stepsCompleted} />
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">
          {resources.chat.clarify.label}
        </p>
        <MarkdownContent content={message.content} />
        <ClarifyingQuestionNote />
      </div>
    );
  }

  return (
    <div className="group/message mb-[26px]">
      {message.runId && (
        <RunCard runId={message.runId} live={message.run} isStreaming={isStreaming} />
      )}
      <MarkdownContent content={message.content} />
      {message.runId && !isStreaming && (
        <PartialAnswerNotice runId={message.runId} live={message.run} />
      )}
      {!isStreaming && <MessageMetaRow message={message} onRegenerate={onRegenerate} />}
    </div>
  );
};
