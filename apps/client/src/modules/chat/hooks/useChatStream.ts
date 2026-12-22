import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { SendMessageBodyModel } from '@/libs/api/generated/model/sendMessageBodyModel';
import type { ReplyEnd, ResumeStreamOptions, SendOptions } from '@/modules/chat/types/types';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { followReply } from '@/modules/chat/streaming/followReply';
import { invalidateSessionList } from '@/modules/chat/streaming/invalidations';
import { createChatSession, postMessage } from '@/modules/chat/streaming/postMessage';
import { beginReply, cancelReply } from '@/modules/chat/streaming/replyControls';
import {
  failReply,
  startRun,
  withEmptyReply,
  withoutLastReply,
} from '@/modules/chat/streaming/replyHistory';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { handleRefusal, replyErrorMessage } from '@/modules/chat/streaming/sendErrors';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';

const chat = useChatStreamStore.getState;

/** Sends a message or re-attaches to a reply, then follows it until it rests in the store. */
export const useChatStream = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // A new chat's reply stays in flight until its Session's route has rendered and calls `restReply`; resting it
  // sooner would flash the empty state.
  const settle = (end: ReplyEnd, newSessionId?: string) => {
    chat().setReply(newSessionId ? { status: 'navigating', end } : end);
    if (newSessionId) {
      void navigate({ to: '/s/$id', params: { id: newSessionId }, replace: true });
    }
  };

  // The error replaces the reply; a new chat that got its Session moves to it, so the failure stays on screen.
  const settleFailure = (err: unknown, newSessionId?: string) => {
    const error = replyErrorMessage(err);
    chat().setHistory((prev) => failReply(prev, error));
    settle({ status: 'failed', error }, newSessionId);
  };

  // A new chat gets its Session first; the send names the reply's stream, then the reply is followed.
  const send = async (content: string, { model, mode, regenerate }: SendOptions) => {
    const signal = beginReply();
    const { history, sessionId: openSessionId, beginSend } = chat();
    const asked = regenerate
      ? withoutLastReply(history)
      : [...history, { id: crypto.randomUUID(), role: 'user' as const, content }];
    beginSend(withEmptyReply(asked));
    let sessionId = openSessionId;
    try {
      if (!sessionId) {
        sessionId = await createChatSession(queryClient, content, mode);
        chat().setSessionId(sessionId);
        // The sidebar can show it now, before its first reply.
        invalidateSessionList(queryClient);
      }
      const { streamId, runId } = await postMessage(queryClient, sessionId, {
        content,
        ...(mode !== CreateSessionBodyReplyMode.run && { model: model as SendMessageBodyModel }),
        ...(regenerate && { regenerate }),
      });
      const { reply: sent, markStreaming, setHistory } = chat();
      markStreaming(streamId);
      if (runId) {
        setHistory((prev) => startRun(prev, runId));
        useInspectorStore.getState().showRun(runId);
      }
      // Stop was pressed before the send named the stream.
      if (sent.status === 'sending' && sent.stopRequested) void cancelReply(streamId);
      const end = await followReply(queryClient, { streamId, sessionId, signal });
      if (end) settle(end, openSessionId ? undefined : sessionId);
    } catch (err) {
      if (handleRefusal(err, queryClient, { model, mode })) {
        // Nothing was persisted or deleted: the thread is as it was, and a refused message returns to the composer.
        chat().rejectSend(history);
        if (!regenerate) useMessageStore.getState().setMessage(content);
      } else if (!signal.aborted) {
        settleFailure(err, openSessionId ? undefined : sessionId);
      }
    }
  };

  // Re-attaches to a reply still in flight, say after a page reload: the stream replays from its
  // start into a fresh assistant Message after the saved ones, so nothing is missing or doubled.
  const resume = async ({ sessionId, streamId }: ResumeStreamOptions) => {
    const { reply, streamId: followed, history, beginResume } = chat();
    // Already following it, or this tab just did and the Session read is not yet refreshed.
    if (isReplyInFlight(reply) || followed === streamId) return;
    const signal = beginReply();
    // A reload just after the worker persisted the reply already lists it; the replay replaces it.
    beginResume(sessionId, streamId, withEmptyReply(history.filter(({ id }) => id !== streamId)));
    try {
      const end = await followReply(queryClient, { streamId, sessionId, signal });
      if (end) settle(end);
    } catch (err) {
      if (!signal.aborted) settleFailure(err);
    }
  };

  return { send, resume };
};
