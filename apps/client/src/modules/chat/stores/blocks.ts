import { create } from 'zustand';
import type { LearnedBlocksState } from '@/modules/chat/types/types';

export const useLearnedBlocksStore = create<LearnedBlocksState>((set) => ({
  learned: {},
  learnBlock: (modelId, reason) =>
    set((state) => ({ learned: { ...state.learned, [modelId]: reason } })),
}));
