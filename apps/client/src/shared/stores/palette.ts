import { create } from 'zustand';
import type { PaletteState } from '@/shared/types/types';

/** The actions modules list in the command palette; here so that no module imports the palette. */
export const usePaletteStore = create<PaletteState>((set) => ({
  actions: [],

  register: (added) => {
    const ids = new Set(added.map((action) => action.id));
    set((state) => ({ actions: [...state.actions.filter((a) => !ids.has(a.id)), ...added] }));
    return () => set((state) => ({ actions: state.actions.filter((a) => !ids.has(a.id)) }));
  },
}));
