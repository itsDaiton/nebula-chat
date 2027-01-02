import type { SessionSearchResult } from '@/libs/api/generated/model/sessionSearchResult';

export type CommandPaletteState = {
  query: string;
  debouncedQuery: string;
  /** The row the User moved to; null while the highlight follows the first row. */
  pickedRow: string | null;
  setQuery: (query: string) => void;
  clearQuery: () => void;
  pickRow: (row: string | null) => void;
};

export type PaletteSessionsGroupProps = {
  sessions: SessionSearchResult[];
  onSelect: (sessionId: string) => void;
};
