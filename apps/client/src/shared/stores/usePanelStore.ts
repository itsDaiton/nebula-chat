import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PanelState } from '@/shared/types/types';
import { safeStorage } from '@/shared/utils/safeStorage';

export const usePanelStore = create<PanelState>()(
  persist(
    (set) => ({
      leftOpen: true,
      rightOpen: false,
      sheetOpen: false,
      newChatPanelOpen: false,
      toggleLeft: () => set((state) => ({ leftOpen: !state.leftOpen })),
      toggleRight: () => set((state) => ({ rightOpen: !state.rightOpen })),
      toggleNewChatPanel: () => set((state) => ({ newChatPanelOpen: !state.newChatPanelOpen })),
      keepNewChatPanel: () => set((state) => ({ rightOpen: state.newChatPanelOpen })),
      closeNewChatPanel: () => set({ newChatPanelOpen: false }),
      // The layout shows one of the two; the other stays harmless until it is reset.
      openRight: ({ sheet = true } = {}) =>
        set((state) => ({
          rightOpen: true,
          sheetOpen: sheet || state.sheetOpen,
        })),
      closeSheet: () => set({ sheetOpen: false }),
      toggleSheet: () => set((state) => ({ sheetOpen: !state.sheetOpen })),
    }),
    {
      name: 'nebula-panels',
      // Version 0 saved the right panel as open whether or not anyone had opened it.
      version: 1,
      migrate: (saved) => ({ ...(saved as Partial<PanelState>), rightOpen: false }),
      storage: createJSONStorage(() => safeStorage),
      // The sheet is a mobile overlay and a new chat always starts closed: neither survives a reload.
      partialize: ({ leftOpen, rightOpen }) => ({ leftOpen, rightOpen }),
    },
  ),
);
