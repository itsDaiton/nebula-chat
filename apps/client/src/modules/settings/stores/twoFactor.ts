import { create } from 'zustand';
import type { TwoFactorSetupState } from '@/modules/settings/types/types';

export const useTwoFactorSetupStore = create<TwoFactorSetupState>((set) => ({
  step: { name: 'idle' },
  goToStep: (step) => set({ step }),
  reset: () => set({ step: { name: 'idle' } }),
}));
