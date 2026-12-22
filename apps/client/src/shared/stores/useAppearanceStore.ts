import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AppearanceState } from '@/shared/types/types';
import { safeStorage } from '@/shared/utils/safeStorage';

export const APPEARANCE_STORAGE_KEY = 'nebula-appearance';

export const useAppearanceStore = create<AppearanceState>()(
  persist(
    (set) => ({
      font: 'geist',
      responseFont: 'match',
      transcriptSize: 'medium',
      transcriptWidth: 'narrow',
      motion: 'system',
      setAppearance: (setting, value) => set((state) => ({ ...state, [setting]: value })),
    }),
    { name: APPEARANCE_STORAGE_KEY, storage: createJSONStorage(() => safeStorage) },
  ),
);

// The tokens live in CSS; attributes on the document switch them everywhere, auth pages included.
const applyAppearance = ({
  font,
  responseFont,
  transcriptSize,
  transcriptWidth,
  motion,
}: AppearanceState) => {
  Object.assign(document.documentElement.dataset, {
    font,
    responseFont,
    transcriptSize,
    transcriptWidth,
    motion,
  });
};
applyAppearance(useAppearanceStore.getState());
useAppearanceStore.subscribe(applyAppearance);
