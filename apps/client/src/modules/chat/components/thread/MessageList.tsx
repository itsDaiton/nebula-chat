import { ChatMessage } from '@/modules/chat/components/message/ChatMessage';
import { StoppedNote } from '@/modules/chat/components/message/StoppedNote';
import { WaitingIndicator } from '@/modules/chat/components/message/WaitingIndicator';
import { answeredPrompt } from '@/modules/chat/utils/composer/answeredPrompt';
import { isEmptyReply } from '@/modules/chat/utils/session/isEmptyReply';
import type { MessageListProps } from '@/modules/chat/types/types';

export const MessageList = ({
  history,
  isStreaming,
  isReplyStopped = false,
  onRegenerate,
  readOnly = false,
}: MessageListProps) => {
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
      {isStreaming && isEmptyReply(last) && <WaitingIndicator />}
      {isReplyStopped && !isStreaming && (
        <StoppedNote onRetry={askAgain(lastPrompt)} hasReply={last?.role === 'assistant'} />
      )}
    </>
  );
};
