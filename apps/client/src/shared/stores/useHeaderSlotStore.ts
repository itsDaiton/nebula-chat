import { create } from 'zustand';
import type { HeaderSlotState } from '@/shared/types/types';

/** The place in the sheet's header where a page puts its own title; null while no such header is on screen. */
export const useHeaderSlotStore = create<HeaderSlotState>()((set) => ({
  slot: null,
  setSlot: (slot) => set({ slot }),
}));
