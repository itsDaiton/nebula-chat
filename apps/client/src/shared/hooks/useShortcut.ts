import { useEventListener } from '@/shared/hooks/useEventListener';
import type { Shortcut } from '@/shared/types/types';

/** Runs `callback` on the shortcut's Ctrl/⌘ chord, in place of the browser's own. */
export const useShortcut = ({ key, shift = false }: Shortcut, callback: () => void) =>
  useEventListener<KeyboardEvent>(
    'keydown',
    (event) => {
      const hasChord =
        (event.ctrlKey || event.metaKey) && !event.altKey && event.shiftKey === shift;
      if (!hasChord || event.key.toLowerCase() !== key.toLowerCase()) return;
      event.preventDefault();
      callback();
    },
    document,
  );
