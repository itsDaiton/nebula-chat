import { create } from 'zustand';
import type { ChatStreamState } from '@/modules/chat/types/types';
import { IDLE_REPLY } from '@/modules/chat/utils/replyState';

export const useChatStreamStore = create<ChatStreamState>((set) => ({
  history: [],
  reply: IDLE_REPLY,
  sessionId: undefined,
  streamId: null,
  isMessageAllowanceReached: false,
  isSpendAllowanceReached: false,
  cancelledRunId: null,
  setHistory: (history) =>
    set((state) => ({
      history: typeof history === 'function' ? history(state.history) : history,
    })),
  setSessionId: (id) => set({ sessionId: id }),
  clearMessageAllowanceReached: () =>
    set({ isMessageAllowanceReached: false, isSpendAllowanceReached: false }),
}));
