import { resources } from '@/resources';
import { useOS } from '@/shared/hooks/useOS';
import type { Shortcut } from '@/shared/types/types';
import { shortcutKeys } from '@/shared/utils/shortcutKeys';

/** The shortcut as menus print it, with the platform modifier first: `⌘ ⇧ Y`. */
export const useShortcutLabel = (shortcut: Shortcut) =>
  [resources.shell.modifier[useOS()], ...shortcutKeys(shortcut)].join(' ');
