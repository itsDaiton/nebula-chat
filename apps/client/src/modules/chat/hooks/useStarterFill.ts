import { useRef } from 'react';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useOnUnmount } from '@/shared/hooks/useOnUnmount';

/** Fills the composer with a starter and focuses it; the starter goes when the chat leaves the screen, unless edited. */
export const useStarterFill = () => {
  const setMessage = useMessageStore((state) => state.setMessage);
  const filled = useRef<string | null>(null);

  const clearOnLeave = useOnUnmount(() => {
    if (useMessageStore.getState().message === filled.current) setMessage('');
  });

  const fill = (prompt: string) => {
    filled.current = prompt;
    setMessage(prompt);
    document.querySelector<HTMLTextAreaElement>('[data-slot="prompt-input-textarea"]')?.focus();
  };

  return { fill, clearOnLeave };
};
