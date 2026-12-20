import { create } from 'zustand';
import type { PremiumModelState } from '@/modules/chat/types/types';

export const usePremiumModelStore = create<PremiumModelState>((set, get) => ({
  learned: [],
  markPremium: (modelId) => {
    if (!get().learned.includes(modelId)) set({ learned: [...get().learned, modelId] });
  },
}));
