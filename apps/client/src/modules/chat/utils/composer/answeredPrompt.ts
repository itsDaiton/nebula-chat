import type { ChatMessage } from '@/modules/chat/types/types';

/** The prompt the thread's last reply answered; undefined when it does not end in a prompt and its reply. */
export const answeredPrompt = (history: ChatMessage[]): string | undefined => {
  const [prompt, reply] = history.slice(-2);
  return prompt?.role === 'user' && reply?.role === 'assistant' ? prompt.content : undefined;
};
