import { ChatMessage } from '@/modules/chat/components/ChatMessage';
import { StoppedReplyNote } from '@/modules/chat/components/StoppedReplyNote';
import { ChatWaitingIndicator } from '@/modules/chat/components/ChatWaitingIndicator';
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
  const prompt = history.at(-2);
  const retryPrompt = history.findLast((message) => message.role === 'user')?.content;
  const canRegenerate =
    !isStreaming && last?.role === 'assistant' && prompt?.role === 'user' && onRegenerate;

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
            onRegenerate={
              canRegenerate && isNewestReply ? () => onRegenerate(prompt.content) : undefined
            }
          />
        );
      })}
      {isStreaming && isEmptyReply(last) && <ChatWaitingIndicator />}
      {isReplyStopped && !isStreaming && (
        <StoppedReplyNote
          onRetry={retryPrompt && onRegenerate ? () => onRegenerate(retryPrompt) : undefined}
        />
      )}
    </>
  );
};
