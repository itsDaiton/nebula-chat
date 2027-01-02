import { memo } from 'react';
import { AssistantMessage } from '@/modules/chat/components/message/AssistantMessage';
import { ReadOnlyMessage } from '@/modules/chat/components/message/ReadOnlyMessage';
import { UserMessage } from '@/modules/chat/components/message/UserMessage';
import type { ChatMessageProps } from '@/modules/chat/types/types';

export const ChatMessage = memo(
  ({ message, onRegenerate, isStreaming, readOnly }: ChatMessageProps) => {
    if (message.role === 'user') return <UserMessage message={message} />;
    if (readOnly) return <ReadOnlyMessage message={message} />;
    return (
      <AssistantMessage message={message} onRegenerate={onRegenerate} isStreaming={isStreaming} />
    );
  },
);

ChatMessage.displayName = 'ChatMessage';
