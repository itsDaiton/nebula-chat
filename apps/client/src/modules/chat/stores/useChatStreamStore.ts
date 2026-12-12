import { create } from 'zustand';
import { onIdentityChange } from '@/modules/auth/utils/identityReset';
import type { ChatStreamState } from '@/modules/chat/types/types';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/streaming/replyState';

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
  beginSend: (history) =>
    set({
      reply: { status: 'sending', stopRequested: false },
      streamId: null,
      isMessageAllowanceReached: false,
      isSpendAllowanceReached: false,
      history,
    }),
  requestStop: () => set({ reply: { status: 'sending', stopRequested: true } }),
  markStreaming: (streamId) => set({ streamId, reply: { status: 'streaming' } }),
  beginResume: (sessionId, streamId, history) =>
    set({ reply: { status: 'streaming' }, sessionId, streamId, history }),
  setReply: (reply) => set({ reply }),
  rejectSend: (history, allowance = {}) => set({ history, reply: IDLE_REPLY, ...allowance }),
  clearSession: () => set({ history: [], sessionId: undefined, reply: IDLE_REPLY }),
  openSession: (sessionId, history) =>
    set(({ reply }) => ({
      history,
      sessionId,
      reply: isReplyInFlight(reply) ? reply : IDLE_REPLY,
    })),
  markRunCancelled: (runId) => set({ cancelledRunId: runId }),
}));

// A spent allowance belonged to the previous Guest; a new identity starts afresh.
onIdentityChange(() => useChatStreamStore.getState().clearAllowanceReached());
