import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { SendMessageBodyModel } from '@/libs/api/generated/model/sendMessageBodyModel';
import type {
  FollowReplyOptions,
  ReplyEnd,
  ResumeStreamOptions,
  SendOptions,
} from '@/modules/chat/types/types';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { followReply } from '@/modules/chat/streaming/followReply';
import { invalidateSessionList } from '@/modules/chat/streaming/invalidations';
import { createChatSession, postMessage } from '@/modules/chat/streaming/postMessage';
import { beginReply, cancelReply, isLatestReader } from '@/modules/chat/streaming/replyControls';
import {
  failReply,
  startRun,
  withEmptyReply,
  withPrompt,
} from '@/modules/chat/streaming/replyHistory';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/streaming/replyState';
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

  const follow = async (options: FollowReplyOptions, newSessionId?: string) => {
    const { signal } = options;
    try {
      const end = await followReply(queryClient, options);
      if (end) {
        settle(end, newSessionId);
        return;
      }
    } catch (err) {
      if (!signal.aborted) settleFailure(err, newSessionId);
    }
    // A Stop the server never heard still settles: a new chat left on `/` would be cleared once idle.
    if (signal.aborted && isLatestReader(signal)) settle(IDLE_REPLY, newSessionId);
  };

  const acceptSend = (streamId: string, runId: string | null | undefined) => {
    const { reply: sent, markStreaming, setHistory } = chat();
    markStreaming(streamId);
    if (runId) {
      setHistory((prev) => startRun(prev, runId));
      useInspectorStore.getState().showRun(runId);
    }
    // Stop was pressed before the send named the stream.
    if (sent.status === 'sending' && sent.stopRequested) void cancelReply(streamId);
  };

  // A new chat gets its Session first; the send names the reply's stream, then the reply is followed.
  const send = async (content: string, { model, mode, regenerate }: SendOptions) => {
    const signal = beginReply();
    const { history, sessionId: openSessionId, beginSend } = chat();
    beginSend(withEmptyReply(withPrompt(history, content, regenerate)));
    let sessionId = openSessionId;
    let newSessionId: string | undefined;
    try {
      if (!sessionId) {
        newSessionId = await createChatSession(queryClient, content, mode);
        sessionId = newSessionId;
        chat().setSessionId(sessionId);
        // The sidebar can show it now, before its first reply.
        invalidateSessionList(queryClient);
      }
      const { streamId, runId } = await postMessage(queryClient, sessionId, {
        content,
        ...(mode !== CreateSessionBodyReplyMode.run && { model: model as SendMessageBodyModel }),
        ...(regenerate && { regenerate }),
      });
      acceptSend(streamId, runId);
      await follow({ streamId, sessionId, signal }, newSessionId);
    } catch (err) {
      if (handleRefusal(err, queryClient, { model, mode })) {
        // Nothing was persisted or deleted: the thread is as it was, and a refused message returns to the composer.
        chat().rejectSend(history);
        if (!regenerate) useMessageStore.getState().setMessage(content);
      } else if (!signal.aborted) {
        settleFailure(err, newSessionId);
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
    await follow({ streamId, sessionId, signal });
  };

  return { send, resume };
};
