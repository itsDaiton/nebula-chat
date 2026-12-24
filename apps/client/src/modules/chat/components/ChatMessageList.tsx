import { ChatMessage } from '@/modules/chat/components/ChatMessage';
import { StoppedReplyNote } from '@/modules/chat/components/StoppedReplyNote';
import { ChatWaitingIndicator } from '@/modules/chat/components/ChatWaitingIndicator';
import { answeredPrompt } from '@/modules/chat/utils/answeredPrompt';
import { isEmptyReply } from '@/modules/chat/utils/isEmptyReply';
import type { ChatMessageListProps } from '@/modules/chat/types/types';

export const ChatMessageList = ({
  history,
  isStreaming,
  isReplyStopped = false,
  onRegenerate,
  readOnly = false,
}: ChatMessageListProps) => {
  const last = history.at(-1);
  const answered = answeredPrompt(history);
  const lastPrompt = history.findLast((message) => message.role === 'user')?.content;
  const askAgain = (prompt: string | undefined) =>
    prompt && onRegenerate ? () => onRegenerate(prompt) : undefined;

  return (
    <>
      {history.map((message, index) => {
        const isNewestReply = index === history.length - 1;
        if (isStreaming && isNewestReply && isEmptyReply(message)) return null;
        return (
          <ChatMessage
            key={message.id}
            message={message}
            readOnly={readOnly}
            isStreaming={isStreaming && isNewestReply}
            onRegenerate={isNewestReply && !isStreaming ? askAgain(answered) : undefined}
          />
        );
      })}
      {isStreaming && isEmptyReply(last) && <ChatWaitingIndicator />}
      {isReplyStopped && !isStreaming && (
        <StoppedReplyNote onRetry={askAgain(lastPrompt)} hasReply={last?.role === 'assistant'} />
      )}
    </>
  );
};
