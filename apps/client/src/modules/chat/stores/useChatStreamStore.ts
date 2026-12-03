import { create } from 'zustand';
import { onIdentityChange } from '@/modules/auth/utils/identityReset';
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
  clearAllowanceReached: () =>
    set({ isMessageAllowanceReached: false, isSpendAllowanceReached: false }),
}));

// A spent allowance belonged to the previous Guest; a new identity starts afresh.
onIdentityChange(() => useChatStreamStore.getState().clearAllowanceReached());
