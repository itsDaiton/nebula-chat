import { create } from 'zustand';
import { onIdentityChange } from '@/modules/auth/utils/session/identityReset';
import type { ChatStreamState } from '@/modules/chat/types/types';
import { cancelRun } from '@/modules/chat/streaming/reply/history';
import { IDLE_REPLY } from '@/modules/chat/streaming/reply/state';

/** The newest Messages a Session opens on: more than a tall screen holds. */
const NEWEST = 30;

export const useChatStreamStore = create<ChatStreamState>((set) => ({
  history: [],
  firstDrawn: 0,
  reply: IDLE_REPLY,
  sessionId: undefined,
  streamId: null,
  allowanceReached: null,
  cancelledRunId: null,
  setHistory: (history) =>
    set((state) => ({
      history: typeof history === 'function' ? history(state.history) : history,
    })),
  setSessionId: (id) => set({ sessionId: id }),
  beginSend: (history) =>
    set({
      reply: { status: 'sending', stopRequested: false },
      streamId: null,
      allowanceReached: null,
      history,
    }),
  requestStop: () => set({ reply: { status: 'sending', stopRequested: true } }),
  markStreaming: (streamId) => set({ streamId, reply: { status: 'streaming' } }),
  beginResume: (sessionId, streamId, history) =>
    set({ reply: { status: 'streaming' }, sessionId, streamId, history }),
  setReply: (reply) => set({ reply }),
  restReply: () =>
    set(({ reply }) => ({ reply: reply.status === 'navigating' ? reply.end : reply })),
  rejectSend: (history, sessionId) => set({ history, sessionId, reply: IDLE_REPLY }),
  markAllowanceReached: (allowanceReached) => set({ allowanceReached }),
  clearSession: () => set({ history: [], firstDrawn: 0, sessionId: undefined, reply: IDLE_REPLY }),
  openSession: (sessionId, history) =>
    set({
      history,
      firstDrawn: Math.max(0, history.length - NEWEST),
      sessionId,
      streamId: null,
      reply: IDLE_REPLY,
    }),
  drawOlder: (count) => set(({ firstDrawn }) => ({ firstDrawn: Math.max(0, firstDrawn - count) })),
  markRunCancelled: (runId) =>
    set((state) => ({ cancelledRunId: runId, history: cancelRun(state.history, runId) })),
}));

// A spent allowance belonged to the previous Guest; a new identity starts afresh.
onIdentityChange(() => useChatStreamStore.setState({ allowanceReached: null }));
