import type { ChatMessage } from '@/modules/chat/types/types';

/** An assistant message with no text and no Run yet: nothing to draw until the first token. */
export const isEmptyReply = (message: ChatMessage | undefined) =>
  message?.role === 'assistant' && !message.content && !message.run;
