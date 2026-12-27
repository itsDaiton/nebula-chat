import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryClient } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { toast as sonner } from 'sonner';
import type { Message } from '@/libs/api/generated/model/message';
import { getListMessagesQueryKey } from '@/libs/api/generated/messages/messages';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import { getGetRunQueryKey } from '@/libs/api/generated/runs/runs';
import type { ChatMessage } from '@/modules/chat/types/types';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { followReply } from '@/modules/chat/streaming/followReply';
import { useAppearanceStore } from '@/shared/stores/useAppearanceStore';
import { API_ROUTE } from '@/test/api';
import { mockOpenReplyStream, mockReplyStream, sseFrame, stepUuid } from '@/test/chat';
import { server } from '@/test/msw';
import { createTestQueryClient } from '@/test/render';

const SESSION_ID = 's1';
const user: ChatMessage = { id: 'u1', role: 'user', content: 'what is 2+2?' };
const reply: ChatMessage = { id: 'a1', role: 'assistant', content: '' };

const saved = (
  id: string,
  role: string,
  content: string,
  patch: Partial<Message> = {},
): Message => ({
  id,
  role,
  content,
  sessionId: SESSION_ID,
  tokenCount: null,
  cached: false,
  model: null,
  estimatedCostUsd: null,
  runId: null,
  contextTokens: null,
  contextMessages: null,
  unansweredRunId: null,
  createdAt: '2026-11-17T00:00:00.000Z',
  ...patch,
});

const history = () => useChatStreamStore.getState().history;

const RUN_ID = '22222222-2222-4222-8222-222222222222';

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

let queryClient: QueryClient;

const follow = (signal = new AbortController().signal) =>
  followReply(queryClient, { streamId: 'st1', sessionId: SESSION_ID, signal });

beforeEach(() => {
  queryClient = createTestQueryClient();
  useChatStreamStore.setState({ history: [user, reply], sessionId: SESSION_ID });
  server.use(
    getListMessagesMockHandler([
      saved('m1', 'user', 'what is 2+2?'),
      saved('m2', 'assistant', '4', { model: 'gpt-4.1', estimatedCostUsd: 0.002 }),
    ]),
  );
});

describe('followReply', () => {
  it('streams the reply into the chat, with its usage and saved meta', async () => {
    server.use(
      mockReplyStream(
        sseFrame('token', { token: '4' }, '1-0'),
        sseFrame('usage', { promptTokens: 10, completionTokens: 2, totalTokens: 12 }, '1-1'),
        sseFrame('end', {}, '1-2'),
      ),
    );
    await expect(follow()).resolves.toEqual({ status: 'idle' });

    await expect
      .poll(() => history().at(-1))
      .toMatchObject({
        content: '4',
        tokenCount: 12,
        model: 'gpt-4.1',
        estimatedCostUsd: 0.002,
      });
  });

  it('types out a reply that arrives all at once, and settles only when all of it shows', async () => {
    const answer = 'One reply in a single burst. '.repeat(5);
    server.use(
      mockReplyStream(sseFrame('token', { token: answer }, '1-0') + sseFrame('end', {}, '1-1')),
    );
    const shown: string[] = [];
    const stop = useChatStreamStore.subscribe(() => shown.push(history().at(-1)?.content ?? ''));

    await follow();
    stop();

    expect(shown.length).toBeGreaterThan(5);
    expect(shown[0]?.length).toBeLessThan(answer.length / 2);
    expect(history().at(-1)?.content).toBe(answer);
  });

  it('shows the rest at once when the User stopped the reply', async () => {
    const answer = 'word '.repeat(200);
    server.use(
      mockReplyStream(
        sseFrame('token', { token: answer }, '1-0') +
          sseFrame('end', { reason: 'cancelled' }, '1-1'),
      ),
    );
    const write = vi.fn();
    const stop = useChatStreamStore.subscribe(write);

    await expect(follow()).resolves.toEqual({ status: 'stopped' });
    stop();

    expect(history().at(-1)?.content).toBe(answer);
    expect(write.mock.calls.length).toBeLessThan(5);
  });

  it('refreshes the saved Messages once the reply completes', async () => {
    server.use(mockReplyStream(sseFrame('end', {}, '1-0')));
    queryClient.setQueryData(getListMessagesQueryKey({ sessionId: SESSION_ID }), []);

    await follow();

    expect(
      queryClient.getQueryState(getListMessagesQueryKey({ sessionId: SESSION_ID }))?.isInvalidated,
    ).toBe(true);
  });

  it('leaves the meta row alone once another Session is on screen', async () => {
    server.use(
      mockReplyStream(sseFrame('token', { token: '4' }, '1-0'), sseFrame('end', {}, '1-1')),
    );
    useChatStreamStore.setState({ sessionId: 'another' });

    await follow();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(history().at(-1)).toEqual({ ...reply, content: '4' });
  });

  it('refreshes nothing after a failed reply', async () => {
    server.use(
      mockReplyStream(
        sseFrame('error', { success: false, error: 'Internal', message: 'Down' }, '1-0'),
      ),
    );
    queryClient.setQueryData(getListMessagesQueryKey({ sessionId: SESSION_ID }), []);
    await expect(follow()).resolves.toEqual({ status: 'failed', error: 'Down' });

    expect(history().at(-1)?.content).toBe('Down');
    expect(
      queryClient.getQueryState(getListMessagesQueryKey({ sessionId: SESSION_ID }))?.isInvalidated,
    ).toBe(false);
  });

  it("refreshes the Run a Run event moved on, so the Inspector's view follows", async () => {
    server.use(
      mockReplyStream(
        sseFrame('run-finished', { runId: RUN_ID, status: 'completed' }, '1-0'),
        sseFrame('end', {}, '1-1'),
      ),
    );
    useChatStreamStore.setState({
      history: [user, { ...reply, run: { steps: [], status: null } }],
    });
    queryClient.setQueryData(getGetRunQueryKey(RUN_ID), { finishedAt: '2026-11-17T00:00:00.000Z' });

    await follow();

    expect(queryClient.getQueryState(getGetRunQueryKey(RUN_ID))?.isInvalidated).toBe(true);
  });

  it("offers Settings when the reply failed on the User's own key", async () => {
    server.use(
      mockReplyStream(
        sseFrame(
          'error',
          { success: false, error: 'InvalidOwnKey', message: 'Key rejected' },
          '1-0',
        ),
        sseFrame('end', {}, '1-1'),
      ),
    );

    const toast = vi.spyOn(sonner, 'error');

    await follow();

    expect(toast).toHaveBeenCalledWith('Key rejected', expect.anything());
  });

  it('writes nothing for a frame that changes nothing', async () => {
    server.use(mockReplyStream(sseFrame('token', {}, '1-0'), sseFrame('end', {}, '1-1')));
    const before = history();
    // With another Session on screen, the saved meta writes nothing either.
    useChatStreamStore.setState({ sessionId: 'another' });

    await follow();

    expect(history()).toBe(before);
  });

  it('shows the saved Messages for an expired stream', async () => {
    server.use(http.get(API_ROUTE.replyStream, () => new HttpResponse(null, { status: 404 })));
    await expect(follow()).resolves.toEqual({ status: 'idle' });

    expect(history().map(({ id }) => id)).toEqual(['m1', 'm2']);
  });

  it('leaves the chat alone when its reader ends while the saved Messages load', async () => {
    const reader = new AbortController();
    server.use(
      http.get(API_ROUTE.replyStream, () => new HttpResponse(null, { status: 404 })),
      getListMessagesMockHandler(() => {
        reader.abort();
        return [saved('m1', 'user', 'what is 2+2?')];
      }),
    );
    const before = history();

    await follow(reader.signal);

    expect(history()).toBe(before);
  });

  it('applies no frame already received once its reader ends', async () => {
    const reader = new AbortController();
    server.use(
      mockReplyStream(
        sseFrame('token', { token: 'one' }, '1-0') +
          sseFrame('usage', { promptTokens: 10, completionTokens: 2, totalTokens: 12 }, '1-1') +
          sseFrame('token', { token: ' two' }, '1-2'),
      ),
    );
    const stop = useChatStreamStore.subscribe(() => reader.abort());

    await follow(reader.signal);
    await nextFrame();
    stop();

    expect(history().at(-1)).toEqual({ ...reply, content: 'one' });
  });
});

describe('followReply — tokens between two painted frames', () => {
  let frames: FrameRequestCallback[];
  const paint = () => {
    for (const callback of frames.splice(0)) callback(0);
  };
  const token = (text: string, id: string) => sseFrame('token', { token: text }, id);

  // No frame comes until `paint`. A hidden tab gets none either, so it is one unless a test says otherwise.
  beforeEach(() => {
    frames = [];
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('reach the chat in one write under reduced motion, however many they are', async () => {
    useAppearanceStore.setState({ motion: 'reduced' });
    const reader = new AbortController();
    server.use(
      mockOpenReplyStream(token('2', '1-0') + token('+2', '1-1') + token(' is 4', '1-2')).handler,
    );
    const write = vi.fn();
    const stop = useChatStreamStore.subscribe(write);

    const following = follow(reader.signal);
    await expect.poll(() => frames).toHaveLength(1);
    paint();
    stop();

    expect(history().at(-1)?.content).toBe('2+2 is 4');
    expect(write).toHaveBeenCalledOnce();
    reader.abort();
    await following;
    useAppearanceStore.setState({ motion: 'system' });
  });

  it('complete the reply in a hidden tab, which paints no frame', async () => {
    server.use(
      mockReplyStream(token('2+2', '1-0'), token(' is 4', '1-1'), sseFrame('end', {}, '1-2')),
    );
    queryClient.setQueryData(getListMessagesQueryKey({ sessionId: SESSION_ID }), []);

    await expect(follow()).resolves.toEqual({ status: 'idle' });
    paint();

    expect(history().at(-1)?.content).toBe('2+2 is 4');
    expect(
      queryClient.getQueryState(getListMessagesQueryKey({ sessionId: SESSION_ID }))?.isInvalidated,
    ).toBe(true);
  });

  it('are applied before the event that follows them', async () => {
    const step = { stepId: stepUuid('writer'), phase: 'output', agent: 'writer', label: 'Writing' };
    const started = { ...step, turn: 0, parentStepId: null };
    server.use(
      mockReplyStream(
        sseFrame('step-started', { ...started, attempt: 1 }, '1-0') +
          token('draft', '1-1') +
          sseFrame('step-started', { ...started, attempt: 2 }, '1-2') +
          token('answer', '1-3') +
          sseFrame('end', {}, '1-4'),
      ),
    );
    useChatStreamStore.setState({
      history: [user, { ...reply, runId: RUN_ID, run: { steps: [], status: null } }],
    });

    await follow();

    expect(history().at(-1)?.content).toBe('answer');
  });

  it('are not added to the saved reply when the stream expired before a reconnect', async () => {
    server.use(
      http.get(API_ROUTE.replyStream, ({ request }) =>
        new URL(request.url).searchParams.has('lastEventId')
          ? new HttpResponse(null, { status: 404 })
          : new HttpResponse(token('half', '1-0')),
      ),
    );

    await expect(follow()).resolves.toEqual({ status: 'idle' });
    paint();

    expect(history().map(({ content }) => content)).toEqual(['what is 2+2?', '4']);
  });

  it('are in the chat before a failed read is reported, so nothing follows the error', async () => {
    server.use(
      http.get(API_ROUTE.replyStream, ({ request }) =>
        new URL(request.url).searchParams.has('lastEventId')
          ? new HttpResponse(null, { status: 403 })
          : new HttpResponse(token('half', '1-0')),
      ),
    );

    await expect(follow()).rejects.toThrow();
    const atFailure = history();
    paint();

    expect(atFailure.at(-1)?.content).toBe('half');
    expect(history()).toBe(atFailure);
  });

  it('are kept when the reader ends, and none reaches the thread opened next', async () => {
    const reader = new AbortController();
    server.use(mockOpenReplyStream(token('one', '1-0')).handler);
    const following = follow(reader.signal);
    await expect.poll(() => frames).toHaveLength(1);

    reader.abort();
    expect(history().at(-1)?.content).toBe('one');

    const other: ChatMessage[] = [user, { ...reply, id: 'a2', content: 'another thread' }];
    useChatStreamStore.getState().openSession('another', other);
    await following;
    paint();

    expect(history()).toBe(other);
  });
});
