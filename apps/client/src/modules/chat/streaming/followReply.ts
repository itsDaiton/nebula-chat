import type { QueryClient } from '@tanstack/react-query';
import type { FollowReplyOptions, ReplyEnd, SseFrame } from '@/modules/chat/types/types';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { applyStreamEvent } from '@/modules/chat/streaming/applyStreamEvent';
import { followStream } from '@/modules/chat/streaming/followStream';
import {
  invalidateCompletedStream,
  invalidateRun,
  invalidateRunThrottled,
} from '@/modules/chat/streaming/invalidations';
import { paceTokens } from '@/modules/chat/streaming/paceTokens';
import { parseFrame } from '@/modules/chat/streaming/parseFrame';
import { offerSettingsForInvalidKey } from '@/modules/chat/streaming/offerSettingsForInvalidKey';
import { showSavedReply, showSavedReplyMeta } from '@/modules/chat/streaming/showSavedReply';

const applyFrame = (queryClient: QueryClient, frame: SseFrame): ReplyEnd | null => {
  const { history, setHistory } = useChatStreamStore.getState();
  const result = applyStreamEvent(history, frame);
  // A frame that changes nothing writes nothing, so the store's subscribers stay quiet.
  if (result.history !== history) setHistory(result.history);
  if (result.invalidOwnKey) offerSettingsForInvalidKey(result.invalidOwnKey);
  if (result.staleRunId) {
    const refresh = frame.event === 'run-finished' ? invalidateRun : invalidateRunThrottled;
    refresh(queryClient, result.staleRunId);
  }
  return result.end ?? null;
};

// Follows a reply into the trailing assistant Message; null once aborted, and throws once retries run out.
export const followReply = async (
  queryClient: QueryClient,
  { streamId, sessionId, signal }: FollowReplyOptions,
): Promise<ReplyEnd | null> => {
  const tokens = paceTokens((token) =>
    applyFrame(queryClient, { event: 'token', data: JSON.stringify({ token }) }),
  );
  // Runs inside `abort()`, before another thread can be on screen.
  signal.addEventListener('abort', tokens.flush, { once: true });

  const onEvent = async (frame: SseFrame): Promise<ReplyEnd | null> => {
    const event = parseFrame(frame);
    if (event?.type === 'token' && !signal.aborted) {
      tokens.add(event.token);
      return null;
    }
    // After Stop nothing should keep typing; any other event waits for the text before it.
    if (event?.type === 'end' && event.reason === 'cancelled') tokens.flush();
    await tokens.drain();
    // Frames already received when the reader ends are dropped: another thread may be on screen.
    return signal.aborted ? null : applyFrame(queryClient, frame);
  };

  const end = await followStream({
    streamId,
    signal,
    onEvent,
    onExpired: () => {
      tokens.flush();
      return showSavedReply(queryClient, sessionId, signal);
    },
  }).finally(tokens.flush);
  if (end && end.status !== 'failed') {
    invalidateCompletedStream(queryClient, sessionId);
    // A failed read leaves the meta row as the stream left it; the invalidation above reports the failure.
    void showSavedReplyMeta(queryClient, sessionId).catch(() => undefined);
  }
  return end;
};
