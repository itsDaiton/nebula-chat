import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { leaveReply } from '@/modules/chat/streaming/replyControls';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import type { LoadedChat } from '@/modules/chat/types/types';
import { findLastModel } from '@/modules/chat/utils/findLastModel';
import { focusComposer } from '@/modules/chat/utils/focusComposer';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';

const clearChat = () => {
  useChatStreamStore.getState().clearSession();
  useInspectorStore.getState().restoreRun(null);
  // The Run toggle chose the last new chat's Reply mode; a new chat starts Direct.
  useRunModeStore.getState().resetRunMode();
  // The Model stays picked, but Parameters belong to the Session left behind.
  useModelStore.getState().setParameters({});
  // The page stays mounted, so its `autoFocus` does not run again.
  focusComposer();
};

const openChat = (sessionId: string, { history, parameters }: LoadedChat) => {
  // The store holds one thread, so the reply of the one before would stream into this one.
  leaveReply();
  useChatStreamStore.getState().openSession(sessionId, history);
  // The Run view opens on the Session's newest Run, never one picked in another Session.
  const newestRun = history.findLast((message) => message.role === 'assistant' && message.runId);
  useInspectorStore.getState().restoreRun(newestRun?.runId ?? null);
  // Only on opening a Session, so a later pick or refetch never resets the composer.
  const lastModel = findLastModel(history);
  const { selectedModel, pickModel } = useModelStore.getState();
  pickModel(lastModel ?? selectedModel, parameters ?? {});
};

/** Points the chat stores at the routed Session once it has `loaded`, or clears them for a new chat. */
export const syncRoutedChat = (sessionId: string | undefined, loaded: LoadedChat | null) => {
  const chat = useChatStreamStore.getState();
  // Deferred: a store write during render warns about updating subscribers mid-render.
  if (!sessionId) {
    if (!isReplyInFlight(chat.reply) && chat.sessionId !== undefined) queueMicrotask(clearChat);
  } else if (loaded && chat.sessionId !== sessionId) {
    queueMicrotask(() => openChat(sessionId, loaded));
  }
};
