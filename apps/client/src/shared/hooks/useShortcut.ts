import { useKeyboardShortcut } from '@/shared/hooks/useKeyboardShortcut';
import type { Shortcut } from '@/shared/types/types';

/** Runs `callback` on the shortcut's Ctrl/⌘ chord. */
export const useShortcut = ({ key, shift }: Shortcut, callback: () => void) =>
  useKeyboardShortcut(key, callback, { ctrl: true, shift });
