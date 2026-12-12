import { resources } from '@/resources';
import { currentOS } from '@/shared/utils/currentOS';
import type { Shortcut } from '@/shared/types/types';
import { shortcutKeys } from '@/shared/utils/shortcutKeys';

/** The shortcut as menus print it, with the platform modifier first: `⌘ ⇧ Y`. */
export const useShortcutLabel = (shortcut: Shortcut) =>
  [resources.shell.modifier[currentOS()], ...shortcutKeys(shortcut)].join(' ');
