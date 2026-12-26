import type { ReactNode } from 'react';
import type { SessionSearchResult } from '@/libs/api/generated/model/sessionSearchResult';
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
  perform: () => void;
  /** Hidden from the palette while false. */
  visible?: boolean;
};

export type CommandPaletteState = {
  actions: PaletteAction[];
  query: string;
  debouncedQuery: string;
  /** The row the User moved to; null while the highlight follows the first row. */
  pickedRow: string | null;
  /** Adds the actions and returns the function that removes them again. */
  register: (actions: PaletteAction[]) => () => void;
  setQuery: (query: string) => void;
  clearQuery: () => void;
  pickRow: (row: string | null) => void;
};

export type PaletteSessionsGroupProps = {
  sessions: SessionSearchResult[];
  onSelect: (sessionId: string) => void;
};
