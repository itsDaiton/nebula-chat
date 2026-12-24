import { DEFAULT_MODELS } from '@nebula-chat/contracts';
import { create } from 'zustand';
import type { ModelState } from '@/modules/chat/types/types';

export const useModelStore = create<ModelState>((set) => ({
  selectedModel: DEFAULT_MODELS.openai,
  setSelectedModel: (selectedModel) => set({ selectedModel }),
}));
