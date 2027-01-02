import { QuestionNote } from '@/modules/chat/components/message/QuestionNote';
import { MessageMeta } from '@/modules/chat/components/message/MessageMeta';
import { PartialNotice } from '@/modules/chat/components/message/PartialNotice';
import { RunCard } from '@/modules/chat/components/run/RunCard';
import { useWaitingRun } from '@/modules/chat/hooks/run/useWaitingRun';
import type { ChatMessageProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { MarkdownContent } from '@/modules/chat/components/message/MarkdownContent';

export const AssistantMessage = ({ message, onRegenerate, isStreaming }: ChatMessageProps) => {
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
        <QuestionNote />
      </div>
    );
  }

  return (
    <div className="group/message mb-[26px]">
      {message.runId && (
        <RunCard runId={message.runId} live={message.run} isStreaming={isStreaming} />
      )}
      <MarkdownContent content={message.content} />
      {message.runId && !isStreaming && <PartialNotice runId={message.runId} live={message.run} />}
      {isStreaming ? (
        // The meta row's height, so the text does not jump as the reply ends.
        <div aria-hidden className="mt-0.5 h-[26px]" />
      ) : (
        <MessageMeta message={message} onRegenerate={onRegenerate} />
      )}
    </div>
  );
};
