import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { beginReply, isLatestReader, stopReply } from '@/modules/chat/streaming/replyControls';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import type { ReplyState } from '@/modules/chat/types/types';
import { API_ROUTE, mockApiError } from '@/test/api';
import { server } from '@/test/msw';

const STREAM_ID = 'st1';
const CANCEL_ROUTE = `${API_ROUTE.replyStream}/cancel`;

const reply = () => useChatStreamStore.getState().reply;
const cancelled = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  useChatStreamStore.setState({ reply: { status: 'streaming' }, streamId: STREAM_ID });
  server.use(
    http.post(CANCEL_ROUTE, ({ params }) => {
      cancelled(params['streamId']);
      return new HttpResponse(null, { status: 202 });
    }),
  );
});

describe('beginReply', () => {
  it('ends the reader of the reply before it, so two never write one thread', () => {
    const older = beginReply();
    const newer = beginReply();

    expect(older.aborted).toBe(true);
    expect(isLatestReader(older)).toBe(false);
    expect(newer.aborted).toBe(false);
    expect(isLatestReader(newer)).toBe(true);
  });
});

describe('stopReply', () => {
  it('cancels a streaming reply, which ends when its stream does', async () => {
    await stopReply();

    expect(cancelled).toHaveBeenCalledWith(STREAM_ID);
    expect(reply()).toEqual({ status: 'streaming' });
  });

  it('defers the cancel while the send has not named the stream', async () => {
    useChatStreamStore.setState({ reply: { status: 'sending', stopRequested: false } });

    await stopReply();

    expect(reply()).toEqual({ status: 'sending', stopRequested: true });
    expect(cancelled).not.toHaveBeenCalled();
  });

  it('stops the reader, still the latest, when the cancel never reaches the server', async () => {
    server.use(mockApiError('post', CANCEL_ROUTE, 503));
    const signal = beginReply();

    await stopReply();

    expect(signal.aborted).toBe(true);
    expect(isLatestReader(signal)).toBe(true);
  });

  it('leaves a reply begun since alone when the cancel never reaches the server', async () => {
    let newer: AbortSignal | undefined;
    server.use(
      http.post(CANCEL_ROUTE, () => {
        newer = beginReply();
        return HttpResponse.error();
      }),
    );
    beginReply();

    await stopReply();

    expect(newer?.aborted).toBe(false);
  });

  it.each<[string, ReplyState]>([
    ['over', IDLE_REPLY],
    ['over but its new chat is still navigating', { status: 'navigating', end: IDLE_REPLY }],
  ])('sends no cancel once the reply is %s', async (_case, state) => {
    useChatStreamStore.setState({ reply: state });

    await stopReply();

    expect(cancelled).not.toHaveBeenCalled();
    expect(reply()).toEqual(state);
  });
});
