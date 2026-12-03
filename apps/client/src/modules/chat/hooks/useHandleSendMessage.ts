import { useCallback } from 'react';
import type { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { ChatMessage, UseHandleSendMessageProps } from '@/modules/chat/types/types';

export const useHandleSendMessage = ({ history, streamMessage }: UseHandleSendMessageProps) => {
  const handleSendMessage = useCallback(
    async (message: string, selectedModel: string, mode?: CreateSessionBodyReplyMode) => {
      const newUserMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: message,
      };

      const updatedMessages = [...history, newUserMessage];

      await streamMessage({ messages: updatedMessages, model: selectedModel, mode });
    },
    [history, streamMessage],
  );

  return { handleSendMessage };
};
