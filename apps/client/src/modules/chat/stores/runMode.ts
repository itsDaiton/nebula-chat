import { create } from 'zustand';
import type { RunModeState } from '@/modules/chat/types/types';

export const useRunModeStore = create<RunModeState>((set) => ({
  isRunMode: false,
  toggleRunMode: () => set((state) => ({ isRunMode: !state.isRunMode })),
  resetRunMode: () => set({ isRunMode: false }),
}));
