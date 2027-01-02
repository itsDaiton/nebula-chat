import { create } from 'zustand';
import type { CommandPaletteState } from '@/modules/commandPalette/types/types';

const SEARCH_DEBOUNCE_MS = 300;

// Module-level timer, outside React and the store state.
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

// Whether the palette is open lives in `useSearchStore`; its actions live in `usePaletteStore`.
export const useCommandPaletteStore = create<CommandPaletteState>((set) => ({
  query: '',
  debouncedQuery: '',
  pickedRow: null,

  setQuery: (query) => {
    set({ query, pickedRow: null });
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      set({ debouncedQuery: query });
    }, SEARCH_DEBOUNCE_MS);
  },

  clearQuery: () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    set({ query: '', debouncedQuery: '', pickedRow: null });
  },

  pickRow: (pickedRow) => set({ pickedRow }),
}));
