import { useRef } from 'react';
import type { UseKeyboardHandlerProps } from '@/modules/chat/types/types';
import { useEventListener } from '@/shared/hooks/useEventListener';
import { useSearchStore } from '@/shared/stores/useSearchStore';

const isOn = (target: EventTarget | null, selector: string) =>
  target instanceof Element && target.matches(selector);

// Shift+Enter is a newline, and Enter on a focused control (or in an IME composition) is not a send.
const isSendKey = (e: KeyboardEvent) =>
  e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isOn(e.target, 'button, a');

/** Sends on Enter, and focuses the composer when typing starts anywhere else on the page. */
export const useKeyboardHandler = ({ canSend, send }: UseKeyboardHandlerProps) => {
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const isSearchOpen = useSearchStore((state) => state.isOpen);

  useEventListener<KeyboardEvent>('keydown', (e) => {
    if (isSendKey(e) && canSend) {
      e.preventDefault();
      send();
      return;
    }
    const isTyping = e.key.length === 1 && !e.ctrlKey && !e.metaKey;
    if (isTyping && !isSearchOpen && !isOn(e.target, 'input, textarea')) inputRef.current?.focus();
  });

  return { inputRef };
};
