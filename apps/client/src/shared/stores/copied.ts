import type { CopiedState } from '@/shared/types/types';
import { create } from 'zustand';

export const useCopiedStore = create<CopiedState>((set) => ({
  copiedId: null,
  setCopiedId: (copiedId) => set({ copiedId }),
}));
