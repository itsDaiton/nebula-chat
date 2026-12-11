import { create } from 'zustand';
import type { ToggleState } from '@/shared/types/types';

export const createToggleStore = () =>
  create<ToggleState>((set) => ({
    isOpen: false,
    open: () => set({ isOpen: true }),
    close: () => set({ isOpen: false }),
    toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  }));
