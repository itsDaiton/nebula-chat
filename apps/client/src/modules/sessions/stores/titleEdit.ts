import type { SessionTitleEditState } from '@/modules/sessions/types/types';
import { create } from 'zustand';

// Keyed by Session so opening another one never inherits an edit left open.
export const useSessionTitleEditStore = create<SessionTitleEditState>((set) => ({
  editingSessionId: null,
  startEditing: (editingSessionId) => set({ editingSessionId }),
  stopEditing: () => set({ editingSessionId: null }),
}));
