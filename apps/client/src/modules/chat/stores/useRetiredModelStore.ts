import { create } from 'zustand';
import type { RetiredModelState } from '@/modules/chat/types/types';

export const useRetiredModelStore = create<RetiredModelState>((set, get) => ({
  learned: [],
  markRetired: (modelId) => {
    if (!get().learned.includes(modelId)) set({ learned: [...get().learned, modelId] });
  },
}));
