import { act, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast as sonner } from 'sonner';
import { getListMessagesQueryKey } from '@/libs/api/generated/messages/messages';
import {
  getGetSessionQueryKey,
  getListSessionsInfiniteQueryKey,
} from '@/libs/api/generated/sessions/sessions';
import { getCreateSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { getGetMessageAllowanceQueryKey } from '@/libs/api/generated/chat/chat';
import {
  getGetMessageAllowanceMockHandler,
  getSendMessageMockHandler,
} from '@/libs/api/generated/chat/chat.msw';
import { useChatStream } from '@/modules/chat/hooks/useChatStream';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { stopReply } from '@/modules/chat/streaming/replyControls';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { syncRoutedChat } from '@/modules/chat/utils/syncRoutedChat';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aMeteredAllowance } from '@/test/allowance';
import { API_ROUTE, mockApiError } from '@/test/api';
import { mockReplyStream, sseFrame as frame } from '@/test/chat';
import { server } from '@/test/msw';
import { createTestQueryClient, renderHookWithQueryClient } from '@/test/render';

const navigate = vi.fn();

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));

const NEW_SESSION_ID = '11111111-1111-4111-8111-111111111111';
const MESSAGE_ID = '22222222-2222-4222-8222-222222222222';
const STREAM_ID = '33333333-3333-4333-8333-333333333333';
const EXISTING_ID = '44444444-4444-4444-8444-444444444444';

const sendMessage = async (result: { current: ReturnType<typeof useChatStream> }) => {
  await act(async () => {
    await result.current.send('what is 2+2?', {
      model: 'gpt-4o-mini',
      parameters: {},
      mode: 'direct',
    });
  });
};

/** Serves the reply stream, plus a send (and a new Session) that point at it. */
const streamFrames = (...frames: string[]) => server.use(mockReplyStream(...frames));

const history = () => useChatStreamStore.getState().history;
const assistantContent = () => history().at(-1)?.content;
const reply = () => useChatStreamStore.getState().reply;
const inFlight = () => isReplyInFlight(reply());

beforeEach(() => {
  vi.clearAllMocks();
  useChatStreamStore.setState({
    history: [],
    reply: IDLE_REPLY,
    sessionId: undefined,
    allowanceReached: null,
    streamId: null,
  });
  useMessageStore.setState({ message: '' });
  server.use(
    getCreateSessionMockHandler(({ request }) =>
      request.json().then((body) => ({
        id: NEW_SESSION_ID,
        title: (body as { title: string }).title,
        createdAt: '2026-10-20T00:00:00.000Z',
        archived: false,
        archivedAt: null,
        messageCount: 0,
        replyMode: 'direct' as const,
        mock: false,
        parameters: {},
      })),
    ),
    getSendMessageMockHandler({ messageId: MESSAGE_ID, streamId: STREAM_ID }),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );
});

describe('useChatStream — send, then subscribe', () => {
  it('sends the message as a Direct reply on the picked Model with its Parameters, after the thread so far', async () => {
    useChatStreamStore.setState({ history: [{ id: 'u1', role: 'user', content: 'older' }] });
    let received: unknown;
    server.use(
      getSendMessageMockHandler(async ({ request }) => {
        received = await request.json();
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.send('newest', {
        model: 'gpt-4o',
        parameters: { effort: 'high' },
        mode: 'direct',
      });
    });

    expect(received).toEqual({
      content: 'newest',
      model: 'gpt-4o',
      parameters: { effort: 'high' },
    });
    expect(history().map(({ content }) => content)).toEqual(['older', 'newest', '']);
  });

  it('names no Model or Parameters on a Run send, since a Run calls only its Agents', async () => {
    let received: unknown;
    server.use(
      getSendMessageMockHandler(async ({ request }) => {
        received = await request.json();
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.send('research this', {
        model: 'gpt-4o',
        parameters: { effort: 'high' },
        mode: 'run',
      });
    });

    expect(received).toEqual({ content: 'research this' });
  });

  it('subscribes to the stream the send answered with', async () => {
    let opened: unknown;
    server.use(
      http.get(API_ROUTE.replyStream, ({ params }) => {
        opened = params['streamId'];
        return new HttpResponse(frame('end', {}), {
          headers: { 'Content-Type': 'text/event-stream' },
        });
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(opened).toBe(STREAM_ID);
  });

  it('accumulates tokens into the trailing assistant message', async () => {
    streamFrames(
      frame('token', { token: '2+2' }),
      frame('token', { token: ' is 4' }),
      frame('end', {}),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    await waitFor(() => expect(assistantContent()).toBe('2+2 is 4'));
  });

  it('starts a new chat by creating a Session titled after the message, then sends to it', async () => {
    let title: unknown;
    let sentTo: unknown;
    server.use(
      getCreateSessionMockHandler(async ({ request }) => {
        title = ((await request.json()) as { title: string }).title;
        return {
          id: NEW_SESSION_ID,
          title: 'x',
          createdAt: '2026-10-20T00:00:00.000Z',
          archived: false,
          archivedAt: null,
          messageCount: 0,
          replyMode: 'direct' as const,
          mock: false,
          parameters: {},
        };
      }),
      getSendMessageMockHandler(({ params }) => {
        sentTo = params['sessionId'];
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(title).toBe('what is 2+2?');
    expect(sentTo).toBe(NEW_SESSION_ID);
    expect(useChatStreamStore.getState().sessionId).toBe(NEW_SESSION_ID);
  });

  it.each([true, false])('leaves the Inspector as the new chat had it: open %s', async (isOpen) => {
    usePanelStore.setState({ rightOpen: !isOpen, newChatPanelOpen: isOpen });
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(usePanelStore.getState().rightOpen).toBe(isOpen);
  });

  it('navigates to the new Session once the reply ends', async () => {
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(navigate).toHaveBeenCalledWith({
      to: '/s/$id',
      params: { id: NEW_SESSION_ID },
      replace: true,
    });
  });

  it('continues an active Session without creating one or navigating', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    let created = false;
    let sentTo: unknown;
    server.use(
      http.post(API_ROUTE.sessions, () => {
        created = true;
        return HttpResponse.json({}, { status: 201 });
      }),
      getSendMessageMockHandler(({ params }) => {
        sentTo = params['sessionId'];
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(created).toBe(false);
    expect(sentTo).toBe(EXISTING_ID);
    expect(inFlight()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('refreshes the sidebar as soon as the new Session exists, before the reply', async () => {
    let releaseStream: () => void = () => undefined;
    server.use(
      http.get(API_ROUTE.replyStream, async () => {
        await new Promise<void>((resolve) => (releaseStream = resolve));
        return new HttpResponse(frame('end', {}), {
          headers: { 'Content-Type': 'text/event-stream' },
        });
      }),
    );
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(getListSessionsInfiniteQueryKey(), { pages: [], pageParams: [] });
    const { result } = renderHookWithQueryClient(() => useChatStream(), { queryClient });

    let sending: Promise<void> = Promise.resolve();
    act(() => {
      sending = result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
      });
    });

    await waitFor(() =>
      expect(queryClient.getQueryState(getListSessionsInfiniteQueryKey())?.isInvalidated).toBe(
        true,
      ),
    );
    expect(inFlight()).toBe(true);
    releaseStream();
    await act(async () => {
      await sending;
    });
  });
});

describe('useChatStream — a failed first reply', () => {
  const GOES_TO_NEW_SESSION = { to: '/s/$id', params: { id: NEW_SESSION_ID }, replace: true };

  // The route must carry the Session before streaming stops, or the chat resets to the greeting.
  const expectHeldForNavigation = () => {
    expect(navigate).toHaveBeenCalledWith(GOES_TO_NEW_SESSION);
    expect(useChatStreamStore.getState()).toMatchObject({
      reply: { status: 'navigating', end: { status: 'failed' } },
      sessionId: NEW_SESSION_ID,
    });
  };

  it('keeps the message and the error in the history and moves to the Session it created', async () => {
    streamFrames(frame('error', { success: false, error: 'Internal', message: 'Provider down' }));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(history().map((m) => m.content)).toEqual(['what is 2+2?', 'Provider down']);
    expectHeldForNavigation();
  });

  it('does the same for a send the server refuses', async () => {
    server.use(
      mockApiError('post', API_ROUTE.sendMessage, 429, {
        success: false,
        error: 'TooManyRequests',
        message: 'Rate limit exceeded, retry in 1 minute',
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(assistantContent()).toBe('Rate limit exceeded, retry in 1 minute');
    expectHeldForNavigation();
  });

  it('falls back to the generic message for an error that has none', async () => {
    server.use(http.post(API_ROUTE.sendMessage, () => HttpResponse.error()));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(reply()).toMatchObject({ status: 'navigating', end: { status: 'failed' } });
    expect(assistantContent()).not.toBe('');
  });

  it('stays on the new chat when no Session was created to move to', async () => {
    server.use(
      mockApiError('post', API_ROUTE.sessions, 500, {
        success: false,
        error: 'Internal',
        message: 'Could not create the Session',
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(assistantContent()).toBe('Could not create the Session');
    expect(navigate).not.toHaveBeenCalled();
    expect(inFlight()).toBe(false);
  });

  it('does not navigate when the failed reply belongs to a Session already open', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    streamFrames(frame('error', { success: false, error: 'Internal', message: 'Provider down' }));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(navigate).not.toHaveBeenCalled();
    expect(inFlight()).toBe(false);
  });
});

describe('useChatStream — stopping a reply', () => {
  /** A stream that sends one token, then holds until the reply is cancelled and ends it as such. */
  const stoppableStream = () => {
    let cancelled: string | undefined;
    let endIt: () => void = () => undefined;
    server.use(
      http.get(API_ROUTE.replyStream, () => {
        const encoder = new TextEncoder();
        return new HttpResponse(
          new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode(frame('token', { token: 'Two' }, '1-1')));
              endIt = () => {
                controller.enqueue(encoder.encode(frame('end', { reason: 'cancelled' }, '1-2')));
                controller.close();
              };
              // Like the Redis flag, a cancel that landed before the stream opened still ends it.
              if (cancelled) endIt();
            },
          }),
          { headers: { 'Content-Type': 'text/event-stream' } },
        );
      }),
      http.post(`${API_ROUTE.replyStream}/cancel`, ({ params }) => {
        cancelled = params['streamId'] as string;
        endIt();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    return { cancelledStream: () => cancelled };
  };

  it('asks the server to cancel the reply, keeping what had streamed', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const { cancelledStream } = stoppableStream();
    const { result } = renderHookWithQueryClient(() => useChatStream());

    let sent: Promise<void> | undefined;
    act(() => {
      sent = result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
      });
    });
    await waitFor(() => expect(assistantContent()).toBe('Two'));
    await act(async () => {
      await stopReply();
      await sent;
    });

    expect(cancelledStream()).toBe(STREAM_ID);
    expect(assistantContent()).toBe('Two');
    expect(reply()).toEqual({ status: 'stopped' });
  });

  it('rests the reply, keeping what had streamed, when the cancel never reaches the server', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    stoppableStream();
    server.use(mockApiError('post', `${API_ROUTE.replyStream}/cancel`, 503));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    let sent: Promise<void> | undefined;
    act(() => {
      sent = result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
      });
    });
    await waitFor(() => expect(assistantContent()).toBe('Two'));
    await act(async () => {
      await stopReply();
      await sent;
    });

    expect(assistantContent()).toBe('Two');
    expect(reply()).toEqual({ status: 'idle' });
  });

  it('cancels a reply stopped while its message was still being sent', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const { cancelledStream } = stoppableStream();
    let releaseSend: (() => void) | undefined;
    server.use(
      getSendMessageMockHandler(async () => {
        await new Promise<void>((resolve) => {
          releaseSend = resolve;
        });
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    let sent: Promise<void> | undefined;
    act(() => {
      sent = result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
      });
    });
    // Stop while the send is held at the server, which only a request that has arrived can be.
    await waitFor(() => expect(releaseSend).toBeDefined());
    await act(async () => {
      await stopReply();
    });
    await act(async () => {
      releaseSend?.();
      await sent;
    });

    expect(cancelledStream()).toBe(STREAM_ID);
    expect(inFlight()).toBe(false);
  });
});

describe('useChatStream — re-attaching', () => {
  it('follows a reply still in flight from its start, after the saved messages', async () => {
    let resumedAfter: string | null | undefined;
    server.use(
      http.get(API_ROUTE.replyStream, ({ request }) => {
        resumedAfter = new URL(request.url).searchParams.get('lastEventId');
        return new HttpResponse(
          frame('token', { token: 'Two' }, '1-1') +
            frame('token', { token: ' plus two' }, '1-2') +
            frame('end', {}, '1-3'),
          { headers: { 'Content-Type': 'text/event-stream' } },
        );
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    useChatStreamStore.setState({
      sessionId: EXISTING_ID,
      history: [{ id: MESSAGE_ID, role: 'user', content: 'what is 2+2?' }],
    });

    await act(async () => {
      await result.current.resume({ sessionId: EXISTING_ID, streamId: STREAM_ID, runId: null });
    });

    expect(resumedAfter).toBeNull();
    expect(history()).toEqual([
      { id: MESSAGE_ID, role: 'user', content: 'what is 2+2?' },
      {
        id: expect.any(String),
        savedId: STREAM_ID,
        role: 'assistant',
        content: 'Two plus two',
      },
    ]);
    expect(useChatStreamStore.getState()).toMatchObject({
      reply: IDLE_REPLY,
      sessionId: EXISTING_ID,
    });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('replaces a saved copy of the reply rather than showing it twice', async () => {
    // A reload that lands after the worker persisted the reply but before its stream ended.
    streamFrames(frame('token', { token: '4' }, '1-1'), frame('end', {}, '1-2'));
    useChatStreamStore.setState({
      sessionId: EXISTING_ID,
      history: [
        { id: MESSAGE_ID, role: 'user', content: 'what is 2+2?' },
        { id: STREAM_ID, role: 'assistant', content: '4' },
      ],
    });
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.resume({ sessionId: EXISTING_ID, streamId: STREAM_ID, runId: null });
    });

    expect(history().map((m) => m.content)).toEqual(['what is 2+2?', '4']);
  });

  it('joins a regeneration from another tab in place of the reply it replaces', async () => {
    streamFrames(frame('token', { token: '4, again' }, '1-1'), frame('end', {}, '1-2'));
    useChatStreamStore.setState({
      sessionId: EXISTING_ID,
      history: [
        { id: MESSAGE_ID, role: 'user', content: 'what is 2+2?' },
        { id: 'old-reply', role: 'assistant', content: '4' },
      ],
    });
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.resume({ sessionId: EXISTING_ID, streamId: STREAM_ID, runId: null });
    });

    expect(history().map((m) => m.content)).toEqual(['what is 2+2?', '4, again']);
  });

  it('leaves a stream it is already following alone', async () => {
    let opened = 0;
    server.use(
      http.get(API_ROUTE.replyStream, () => {
        opened += 1;
        return new HttpResponse(frame('end', {}));
      }),
    );
    useChatStreamStore.setState({ reply: { status: 'streaming' }, streamId: STREAM_ID });
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.resume({ sessionId: EXISTING_ID, streamId: STREAM_ID, runId: null });
    });

    expect(opened).toBe(0);
  });
});

describe('useChatStream — another Session opened mid-reply', () => {
  const OTHER_ID = '66666666-6666-4666-8666-666666666666';
  const otherThread = [
    { id: 'b1', role: 'user' as const, content: 'question in B' },
    { id: 'b2', role: 'assistant' as const, content: 'Saved answer in B.' },
  ];

  const openOther = async () => {
    await act(async () => {
      syncRoutedChat(OTHER_ID, { history: otherThread, parameters: {} });
      await Promise.resolve();
    });
    expect(useChatStreamStore.getState().sessionId).toBe(OTHER_ID);
  };

  const expectOtherUntouched = () =>
    expect(useChatStreamStore.getState()).toMatchObject({
      history: otherThread,
      sessionId: OTHER_ID,
      reply: IDLE_REPLY,
    });

  /** A reply stream the test feeds chunk by chunk. */
  const heldStream = () => {
    const encoder = new TextEncoder();
    let push: ((chunk: string) => void) | undefined;
    server.use(
      http.get(
        API_ROUTE.replyStream,
        () =>
          new HttpResponse(
            new ReadableStream<Uint8Array>({
              start: (controller) => {
                push = (chunk) => controller.enqueue(encoder.encode(chunk));
              },
            }),
            { headers: { 'Content-Type': 'text/event-stream' } },
          ),
      ),
    );
    return { push: (chunk: string) => push?.(chunk), isOpen: () => push !== undefined };
  };

  /** Holds the send at the server until `answer` lets it finish. */
  const heldSend = (respond: () => Response) => {
    let release: (() => void) | undefined;
    server.use(
      http.post(API_ROUTE.sendMessage, async () => {
        await new Promise<void>((resolve) => (release = resolve));
        return respond();
      }),
    );
    return { arrived: () => release !== undefined, answer: () => release?.() };
  };

  const startSend = (result: { current: ReturnType<typeof useChatStream> }) => {
    let sent: Promise<void> = Promise.resolve();
    act(() => {
      sent = result.current.send('question in A', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
      });
    });
    return { finish: () => act(() => sent) };
  };

  it("keeps the rest of the reply out of the other Session's thread", async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const stream = heldStream();
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(stream.isOpen()).toBe(true));
    stream.push(frame('token', { token: 'A-one' }, '1-0'));
    await waitFor(() => expect(assistantContent()).toBe('A-one'));

    await openOther();
    await finish();

    expectOtherUntouched();
  });

  it('marks the Session left behind stale, so going back reads its prompt and its reply', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const stream = heldStream();
    const queryClient = createTestQueryClient();
    const { result } = renderHookWithQueryClient(() => useChatStream(), { queryClient });
    const { finish } = startSend(result);
    await waitFor(() => expect(stream.isOpen()).toBe(true));
    const keys = [
      getListMessagesQueryKey({ sessionId: EXISTING_ID }),
      getGetSessionQueryKey(EXISTING_ID),
    ];
    keys.forEach((key) => queryClient.setQueryData(key, []));

    await openOther();
    await finish();

    expect(keys.map((key) => queryClient.getQueryState(key)?.isInvalidated)).toEqual([true, true]);
  });

  it('follows the same reply again from its start on going back', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const stream = heldStream();
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(stream.isOpen()).toBe(true));
    await openOther();
    await finish();

    streamFrames(frame('token', { token: 'whole reply' }, '1-0'), frame('end', {}, '1-1'));
    await act(async () => {
      syncRoutedChat(EXISTING_ID, {
        history: [{ id: 'a1', role: 'user', content: 'question in A' }],
        parameters: {},
      });
      await Promise.resolve();
      await result.current.resume({ sessionId: EXISTING_ID, streamId: STREAM_ID, runId: null });
    });

    expect(history().map(({ content }) => content)).toEqual(['question in A', 'whole reply']);
  });

  it('does not pull the User back to a new chat they left before its reply ended', async () => {
    const stream = heldStream();
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(stream.isOpen()).toBe(true));

    await openOther();
    await finish();

    expect(navigate).not.toHaveBeenCalled();
    expectOtherUntouched();
  });

  it('still sends a message left while its new Session was being created', async () => {
    let releaseSession: (() => void) | undefined;
    let sentTo: unknown;
    server.use(
      http.post(API_ROUTE.sessions, async () => {
        await new Promise<void>((resolve) => (releaseSession = resolve));
        return HttpResponse.json({ id: NEW_SESSION_ID }, { status: 201 });
      }),
      getSendMessageMockHandler(({ params }) => {
        sentTo = params['sessionId'];
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(releaseSession).toBeDefined());

    await openOther();
    releaseSession?.();
    await finish();

    expect(sentTo).toBe(NEW_SESSION_ID);
    expect(navigate).not.toHaveBeenCalled();
    expectOtherUntouched();
  });

  it('attaches nothing to the other Session when the send is accepted after leaving', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    useInspectorStore.setState({ selectedRunId: null });
    const send = heldSend(() =>
      HttpResponse.json({ messageId: MESSAGE_ID, streamId: STREAM_ID, runId: 'run-of-a' }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(send.arrived()).toBe(true));

    await openOther();
    send.answer();
    await finish();

    expectOtherUntouched();
    expect(useInspectorStore.getState().selectedRunId).toBeNull();
  });

  it.each([
    ['an empty composer takes the text back', '', 'question in A'],
    ['a draft typed meanwhile stays', 'draft in B', 'draft in B'],
  ])('toasts a send that fails after leaving: %s', async (_case, draft, expected) => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const toast = vi.spyOn(sonner, 'error');
    const send = heldSend(() =>
      HttpResponse.json(
        { success: false, error: 'Internal', message: 'Send failed' },
        { status: 500 },
      ),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(send.arrived()).toBe(true));

    await openOther();
    useMessageStore.setState({ message: draft });
    send.answer();
    await finish();

    expect(toast).toHaveBeenCalledWith('Send failed');
    expect(useMessageStore.getState().message).toBe(expected);
    expectOtherUntouched();
  });

  it('leaves the other thread alone when the send is refused after leaving', async () => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    const send = heldSend(() =>
      HttpResponse.json(
        { success: false, error: 'MessageAllowanceReached', message: 'Spent' },
        { status: 403 },
      ),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());
    const { finish } = startSend(result);
    await waitFor(() => expect(send.arrived()).toBe(true));

    await openOther();
    send.answer();
    await finish();

    expect(useChatStreamStore.getState().allowanceReached).toBe('message');
    expectOtherUntouched();
  });
});

describe('useChatStream — regenerating', () => {
  const askTwice = async (firstSend: Parameters<typeof server.use>[0]) => {
    useChatStreamStore.setState({
      sessionId: EXISTING_ID,
      history: [
        { id: 'saved-prompt', role: 'user', content: 'what is 2+2?' },
        { id: 'saved-reply', role: 'assistant', content: '4' },
      ],
    });
    server.use(firstSend);
    const { result } = renderHookWithQueryClient(() => useChatStream());
    await sendMessage(result);

    let received: { regenerateMessageId?: string } = {};
    server.use(
      getSendMessageMockHandler(async ({ request }) => {
        received = (await request.json()) as typeof received;
        return { messageId: MESSAGE_ID, streamId: STREAM_ID };
      }),
    );
    streamFrames(frame('end', {}));
    await act(async () => {
      await result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
        regenerate: true,
      });
    });
    return received.regenerateMessageId;
  };

  it('names the prompt as the server stored it, not by its text', async () => {
    streamFrames(frame('end', {}));

    const named = await askTwice(
      getSendMessageMockHandler({ messageId: MESSAGE_ID, streamId: STREAM_ID }),
    );

    expect(named).toBe(MESSAGE_ID);
  });

  it('never names an earlier prompt with the same text when the newest one was not sent', async () => {
    const named = await askTwice(http.post(API_ROUTE.sendMessage, () => HttpResponse.error()));

    expect(named).toEqual(expect.any(String));
    expect(named).not.toBe('saved-prompt');
    expect(history().map(({ id }) => id)).toContain('saved-reply');
  });
});

describe('useChatStream — message allowance', () => {
  const allowanceEnvelope = {
    success: false,
    error: 'MessageAllowanceReached',
    message: 'Message allowance exceeded: a Guest can send at most 10 messages.',
  };

  it('flags the reached allowance and returns the refused message to the composer', async () => {
    server.use(mockApiError('post', API_ROUTE.sendMessage, 403, allowanceEnvelope));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendMessage(result);

    expect(history()).toEqual([]);
    expect(useMessageStore.getState().message).toBe('what is 2+2?');
    expect(useChatStreamStore.getState()).toMatchObject({
      allowanceReached: 'message',
      reply: IDLE_REPLY,
    });
  });

  it('leaves the thread and the composer alone when a regeneration is refused', async () => {
    const thread = [
      { id: 'u1', role: 'user' as const, content: 'what is 2+2?' },
      { id: 'a1', role: 'assistant' as const, content: '4' },
    ];
    useChatStreamStore.setState({ history: thread, sessionId: EXISTING_ID });
    server.use(mockApiError('post', API_ROUTE.sendMessage, 403, allowanceEnvelope));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await act(async () => {
      await result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'direct',
        regenerate: true,
      });
    });

    expect(history()).toEqual(thread);
    expect(useMessageStore.getState().message).toBe('');
  });

  it('refreshes the message allowance after a send refused at it', async () => {
    server.use(mockApiError('post', API_ROUTE.sendMessage, 403, allowanceEnvelope));
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(getGetMessageAllowanceQueryKey(), aMeteredAllowance(1));
    const { result } = renderHookWithQueryClient(() => useChatStream(), { queryClient });

    await sendMessage(result);

    expect(queryClient.getQueryState(getGetMessageAllowanceQueryKey())?.isInvalidated).toBe(true);
  });
});

describe('useChatStream — a Run', () => {
  const RUN_ID = '55555555-5555-4555-8555-555555555555';

  const sendRun = async (result: { current: ReturnType<typeof useChatStream> }) => {
    await act(async () => {
      await result.current.send('what is 2+2?', {
        model: 'gpt-4o-mini',
        parameters: {},
        mode: 'run',
      });
    });
  };

  beforeEach(() => {
    useChatStreamStore.setState({ sessionId: EXISTING_ID });
    useInspectorStore.setState({ selectedRunId: null });
  });

  it('sends the message in Run mode and shows its Run in the Inspector', async () => {
    let received: unknown;
    server.use(
      getSendMessageMockHandler(async ({ request }) => {
        received = await request.json();
        return { messageId: MESSAGE_ID, streamId: STREAM_ID, runId: RUN_ID };
      }),
    );
    streamFrames(frame('end', {}));
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendRun(result);

    expect(received).toMatchObject({ content: 'what is 2+2?' });
    expect(history().at(-1)?.runId).toBe(RUN_ID);
    expect(useInspectorStore.getState()).toMatchObject({ selectedRunId: RUN_ID });
  });

  it('returns the message to the composer when a Run is forbidden', async () => {
    server.use(
      mockApiError('post', API_ROUTE.sendMessage, 403, {
        success: false,
        error: 'Forbidden',
        message: 'Runs are for registered users.',
      }),
    );
    const { result } = renderHookWithQueryClient(() => useChatStream());

    await sendRun(result);

    expect(useMessageStore.getState().message).toBe('what is 2+2?');
    expect(history()).toEqual([]);
    expect(reply()).toEqual(IDLE_REPLY);
  });
});
