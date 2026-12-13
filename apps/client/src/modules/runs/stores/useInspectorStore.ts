import { create } from 'zustand';
import type { InspectorState } from '@/modules/runs/types/types';
import { usePanelStore } from '@/shared/stores/usePanelStore';

export const useInspectorStore = create<InspectorState>()((set) => ({
  selectedRunId: null,
  selectRun: (runId) => {
    set({ selectedRunId: runId });
    usePanelStore.getState().openRight();
  },
  showRun: (runId) => {
    set({ selectedRunId: runId });
    usePanelStore.getState().openRight({ sheet: false });
  },
  restoreRun: (selectedRunId) => set({ selectedRunId }),
}));
