import type { ReactNode } from 'react';
import type { Shortcut } from '@/shared/types/types';

export type PaletteAction = {
  id: string;
  group: string;
  label: string;
  keywords?: string[];
  icon: ReactNode;
  /** Listed as the action's hint; the owner binds the same shortcut. */
  shortcut?: Shortcut;
  /** A tag at the end of the row, e.g. `Admin`. */
  badge?: string;
  perform: () => void;
  /** Hidden from the palette while false. */
  visible?: boolean;
};

export type CommandPaletteState = {
  actions: PaletteAction[];
  query: string;
  debouncedQuery: string;
  /** Adds the actions and returns the function that removes them again. */
  register: (actions: PaletteAction[]) => () => void;
  setQuery: (query: string) => void;
  clearQuery: () => void;
};

export type PaletteSessionsGroupProps = {
  onSelect: (sessionId: string) => void;
};

export type HighlightedTextProps = {
  text: string;
  query: string;
};
