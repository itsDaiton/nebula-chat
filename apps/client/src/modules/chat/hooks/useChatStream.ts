import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import type { SentMessage } from '@/libs/api/generated/model/sentMessage';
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
import { invalidateLeftReply, invalidateSessionList } from '@/modules/chat/streaming/invalidations';
import { createChatSession, postMessage } from '@/modules/chat/streaming/postMessage';
import { beginReply, cancelReply, isLatestReader } from '@/modules/chat/streaming/replyControls';
import {
  failReply,
  savedPromptId,
  startRun,
  withEmptyReply,
  withPrompt,
  withSavedPrompt,
} from '@/modules/chat/streaming/replyHistory';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/streaming/replyState';
import {
  handleRefusal,
  replyErrorMessage,
  returnLeftSend,
} from '@/modules/chat/streaming/sendErrors';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';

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
      if (end && !signal.aborted) {
        settle(end, newSessionId);
        return;
      }
    } catch (err) {
      if (!signal.aborted) settleFailure(err, newSessionId);
    }
    if (!signal.aborted) return;
    // A Stop the server never heard still settles: a new chat left on `/` would be cleared once idle.
    if (isLatestReader(signal)) settle(IDLE_REPLY, newSessionId);
    else invalidateLeftReply(queryClient, options.sessionId);
  };

  const acceptSend = ({ messageId, streamId, runId }: SentMessage) => {
    const { reply: sent, markStreaming, setHistory } = chat();
    markStreaming(streamId);
    setHistory((prev) => withSavedPrompt(prev, messageId));
    if (runId) {
      setHistory((prev) => startRun(prev, runId));
      useInspectorStore.getState().showRun(runId);
    }
    // Stop was pressed before the send named the stream.
    if (sent.status === 'sending' && sent.stopRequested) void cancelReply(streamId);
  };

  // A new chat gets its Session first; the send names the reply's stream, then the reply is followed.
  const send = async (content: string, options: SendOptions) => {
    const { model, parameters, mode, regenerate } = options;
    const signal = beginReply();
    const { history, sessionId: openSessionId, beginSend } = chat();
    const thread = withPrompt(history, content, regenerate);
    beginSend(withEmptyReply(thread));
    let sessionId = openSessionId;
    let newSessionId: string | undefined;
    try {
      if (!sessionId) {
        newSessionId = await createChatSession(queryClient, content, mode);
        sessionId = newSessionId;
        // Left meanwhile, the message is still sent, but the Session now on screen stays.
        if (!signal.aborted) {
          usePanelStore.getState().keepNewChatPanel();
          chat().setSessionId(sessionId);
        }
        // The sidebar can show it now, before its first reply.
        invalidateSessionList(queryClient);
      }
      const sent = await postMessage(queryClient, sessionId, {
        content,
        ...(mode !== CreateSessionBodyReplyMode.run && {
          model: model as SendMessageBodyModel,
          parameters,
        }),
        ...(regenerate && { regenerateMessageId: savedPromptId(thread) }),
      });
      if (!signal.aborted) acceptSend(sent);
      await follow({ streamId: sent.streamId, sessionId, signal }, newSessionId);
    } catch (err) {
      const isRefused = handleRefusal(err, queryClient, options);
      if (signal.aborted) {
        returnLeftSend(err, content, { isRefused, regenerate });
      } else if (isRefused) {
        // Nothing was persisted or deleted: the chat is as it was (a new one without its Session, so its draft is not
        // cleared as if left), and a refused message returns to the composer.
        chat().rejectSend(history, openSessionId);
        if (!regenerate) useMessageStore.getState().setMessage(content);
      } else {
        settleFailure(err, newSessionId);
      }
    }
  };

  // Re-attaches to a reply still in flight, say after a page reload: the stream replays from its
  // start into a fresh assistant Message after the saved ones, so nothing is missing or doubled.
  const resume = async ({ sessionId, streamId, runId }: ResumeStreamOptions) => {
    const { reply, streamId: followed, history, beginResume } = chat();
    // Already following it, or this tab just did and the Session read is not yet refreshed.
    if (isReplyInFlight(reply) || followed === streamId) return;
    const signal = beginReply();
    // A reload just after the worker persisted the reply already lists it; the replay replaces it.
    beginResume(sessionId, streamId, withEmptyReply(history.filter(({ id }) => id !== streamId)));
    if (runId) {
      // The stream names its Run only once it ends, and the card needs it from the start.
      chat().setHistory((prev) => startRun(prev, runId));
      useInspectorStore.getState().restoreRun(runId);
    }
    await follow({ streamId, sessionId, signal });
  };

  return { send, resume };
};
