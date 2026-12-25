import { DEFAULT_MODELS } from '@nebula-chat/contracts';
import { create } from 'zustand';
import type { ModelState } from '@/modules/chat/types/types';

export const useModelStore = create<ModelState>((set) => ({
  selectedModel: DEFAULT_MODELS.openai,
  parameters: {},
  pickModel: (selectedModel, parameters) => set({ selectedModel, parameters }),
  setParameters: (parameters) => set({ parameters }),
}));
