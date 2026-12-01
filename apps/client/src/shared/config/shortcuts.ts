import type { Shortcut } from '@/shared/types/types';

// Each shortcut is bound, listed in the palette and printed in menus from this one entry.
export const SHORTCUTS = {
  newChat: { key: 'e' },
  search: { key: 'k' },
  settings: { key: ',' },
  toggleLeftPanel: { key: 'b' },
  toggleRightPanel: { key: 'i' },
  switchModel: { key: 'l', shift: true },
  toggleTheme: { key: 'y', shift: true },
  openAdmin: { key: 'u', shift: true },
} satisfies Record<string, Shortcut>;
