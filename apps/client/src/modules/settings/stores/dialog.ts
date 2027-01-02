import { create } from 'zustand';
import { onIdentityChange } from '@/modules/auth/utils/session/identityReset';
import type { SettingsDialogState } from '@/modules/settings/types/types';

export const useSettingsDialogStore = create<SettingsDialogState>((set) => ({
  isOpen: false,
  section: 'profile',
  query: '',
  openSettings: (section = 'profile') => set({ isOpen: true, section }),
  closeSettings: () => set({ isOpen: false, query: '' }),
  selectSection: (section) => set({ section }),
  changeQuery: (query) => set({ query }),
}));

// The dialog was the previous user's.
onIdentityChange(() => useSettingsDialogStore.getState().closeSettings());
