import { act, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { AppError } from '@nebula-chat/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Message } from '@/libs/api/generated/model/message';
import type { Parameters } from '@/libs/api/generated/model/parameters';
import type { SessionDetail } from '@/libs/api/generated/model/sessionDetail';
import { getGetSessionQueryKey } from '@/libs/api/generated/sessions/sessions';
import { getGetSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { getListMessagesQueryKey } from '@/libs/api/generated/messages/messages';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { beginReply } from '@/modules/chat/streaming/replyControls';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { useChatSession } from '@/modules/chat/hooks/useChatSession';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { API_ROUTE, mockApiError } from '@/test/api';
import { server } from '@/test/msw';
import { createTestQueryClient, renderHookWithQueryClient } from '@/test/render';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const FAILING_ID = '22222222-2222-4222-8222-222222222222';

const aMessage = (id: string, sessionId: string, role: string, content: string): Message => ({
  id,
  sessionId,
  role,
  content,
  tokenCount: null,
  cached: false,
  model: null,
  estimatedCostUsd: null,
  runId: null,
  contextTokens: null,
  contextMessages: null,
  unansweredRunId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
});

// The server narrows the list to the requested session, so the messages
// are only served to a request that names it.
const serveSession = (
  messages = [aMessage('m1', SESSION_ID, 'user', 'a question')],
  activeStreamId: string | null = null,
  parameters: Parameters = {},
) =>
  server.use(
    getGetSessionMockHandler({
      id: SESSION_ID,
      title: 'Chat',
      createdAt: '2026-01-01T00:00:00.000Z',
      archived: false,
      archivedAt: null,
      messageCount: 0,
      replyMode: 'direct' as const,
      mock: false,
      parameters,
      activeStreamId,
      activeRunId: null,
      waitingRun: null,
    }),
    getListMessagesMockHandler(({ request }) =>
      new URL(request.url).searchParams.get('sessionId') === SESSION_ID ? messages : [],
    ),
  );

const chat = () => useChatStreamStore.getState();

beforeEach(() => {
  useChatStreamStore.setState({
    history: [],
    reply: IDLE_REPLY,
    sessionId: undefined,
  });
  useModelStore.setState({ selectedModel: 'gpt-4o-mini', parameters: {} });
});

describe('useChatSession', () => {
  it('loads the session named in the route into the chat history', async () => {
    serveSession([
      aMessage('m1', SESSION_ID, 'user', 'a question'),
      aMessage('m2', SESSION_ID, 'assistant', 'an answer'),
    ]);

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(chat().history).toEqual([
      {
        id: 'm1',
        role: 'user',
        content: 'a question',
        tokenCount: null,
        model: null,
        estimatedCostUsd: null,
        runId: null,
        contextTokens: null,
        contextMessages: null,
      },
      {
        id: 'm2',
        role: 'assistant',
        content: 'an answer',
        tokenCount: null,
        model: null,
        estimatedCostUsd: null,
        runId: null,
        contextTokens: null,
        contextMessages: null,
      },
    ]);
    expect(chat().sessionId).toBe(SESSION_ID);
  });

  it('names the reply still streaming, for the chat to re-attach to', async () => {
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    serveSession(undefined, STREAM_ID);

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(result.current.activeStreamId).toBe(STREAM_ID));
  });

  it('names no reply when none is in flight', async () => {
    serveSession();

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.activeStreamId).toBeNull();
  });

  it('reports loading until the session has arrived', () => {
    serveSession();

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    expect(result.current.isLoading).toBe(true);
  });

  it('surfaces a session the caller cannot see as a typed AppError', async () => {
    server.use(
      mockApiError('get', API_ROUTE.session, 404, {
        success: false,
        error: 'NotFound',
        message: 'Session not found',
      }),
      getListMessagesMockHandler([]),
    );

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(result.current.error).toBeInstanceOf(AppError));
    expect(result.current.error?.message).toBe('Session not found');
    expect(chat().sessionId).toBeUndefined();
  });

  it('drops the error of a Session left while its retry still runs', async () => {
    serveSession();
    server.use(
      http.get(API_ROUTE.session, ({ params }) =>
        params.sessionId === FAILING_ID ? new HttpResponse(null, { status: 404 }) : undefined,
      ),
    );
    const { result, rerender } = renderHookWithQueryClient(({ id }) => useChatSession(id), {
      initialProps: { id: FAILING_ID },
    });
    await waitFor(() => expect(result.current.error).toBeInstanceOf(AppError));

    server.use(http.get(API_ROUTE.session, () => new Promise<undefined>(() => {}), { once: true }));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    rerender({ id: SESSION_ID });

    expect(result.current.isRetrying).toBe(false);
    expect(result.current.error).toBeNull();
    await waitFor(() => expect(chat().sessionId).toBe(SESSION_ID));
  });

  it('waits out a refetch of stale messages rather than loading them', async () => {
    // A finished stream invalidates messages; load from the refetch, not the stale cache.
    // It invalidates by the parameterless key, a prefix of every per-session key.
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(getListMessagesQueryKey({ sessionId: SESSION_ID }), []);
    await queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
    serveSession([aMessage('m1', SESSION_ID, 'user', 'fresh')]);

    renderHookWithQueryClient(() => useChatSession(SESSION_ID), { queryClient });

    await waitFor(() => expect(chat().history.map((m) => m.content)).toEqual(['fresh']));
  });

  it('keeps the live history of the session already in the chat', async () => {
    // Post-stream navigation arrives with the reply already streamed; reloading it would flash.
    useChatStreamStore.setState({
      sessionId: SESSION_ID,
      history: [{ id: 'live', savedId: 'm1', role: 'assistant', content: 'streamed' }],
    });
    serveSession([aMessage('m1', SESSION_ID, 'assistant', 'streamed')]);

    const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(chat().history.map((m) => m.id)).toEqual(['live']);
  });

  describe('once another tab has moved the open Session on', () => {
    const asked = { id: 'row-1', savedId: 'm1', role: 'user' as const, content: 'q1' };
    const answered = { id: 'row-2', savedId: 'm2', role: 'assistant' as const, content: 'a1' };
    const FAILED = { status: 'failed', error: 'boom' } as const;
    const saved = [
      aMessage('m1', SESSION_ID, 'user', 'q1'),
      aMessage('m2', SESSION_ID, 'assistant', 'a1'),
      aMessage('m3', SESSION_ID, 'user', 'q2'),
      aMessage('m4', SESSION_ID, 'assistant', 'a2'),
    ];
    const contents = () => chat().history.map(({ content }) => content);

    it('takes in a prompt and its reply this thread never saw', async () => {
      useChatStreamStore.setState({ sessionId: SESSION_ID, history: [asked, answered] });
      serveSession(saved);

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(contents()).toEqual(['q1', 'a1', 'q2', 'a2']));
    });

    it('takes in a reply regenerated under a prompt it has', async () => {
      useChatStreamStore.setState({ sessionId: SESSION_ID, history: [asked, answered] });
      serveSession([
        aMessage('m1', SESSION_ID, 'user', 'q1'),
        aMessage('m5', SESSION_ID, 'assistant', 'a1, again'),
      ]);

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(contents()).toEqual(['q1', 'a1, again']));
    });

    it('takes in a new prompt over a reply that failed here', async () => {
      const error = { id: 'row-2', role: 'assistant' as const, content: 'boom' };
      useChatStreamStore.setState({
        sessionId: SESSION_ID,
        history: [asked, error],
        reply: FAILED,
      });
      serveSession(saved);

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(contents()).toEqual(['q1', 'a1', 'q2', 'a2']));
      expect(chat().reply).toEqual(IDLE_REPLY);
    });

    it('takes in a newer reply over one that was stopped here', async () => {
      useChatStreamStore.setState({
        sessionId: SESSION_ID,
        history: [asked, answered],
        reply: { status: 'stopped' },
      });
      serveSession([
        aMessage('m1', SESSION_ID, 'user', 'q1'),
        aMessage('m5', SESSION_ID, 'assistant', 'a1, again'),
      ]);

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(contents()).toEqual(['q1', 'a1, again']));
      expect(chat().reply).toEqual(IDLE_REPLY);
    });

    it('keeps the error of a regeneration that failed here over the older reply it still has cached', async () => {
      const error = { id: 'row-3', role: 'assistant' as const, content: 'boom' };
      useChatStreamStore.setState({
        sessionId: SESSION_ID,
        history: [asked, error],
        reply: FAILED,
      });
      serveSession(saved.slice(0, 2));

      const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(contents()).toEqual(['q1', 'boom']);
    });

    it('keeps the error of a send that failed after its prompt was stored', async () => {
      const unconfirmed = { id: 'row-3', role: 'user' as const, content: 'q2' };
      const error = { id: 'row-4', role: 'assistant' as const, content: 'boom' };
      useChatStreamStore.setState({
        sessionId: SESSION_ID,
        history: [asked, answered, unconfirmed, error],
        reply: FAILED,
      });
      serveSession(saved.slice(0, 3));

      const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(contents()).toEqual(['q1', 'a1', 'q2', 'boom']);
    });

    it('keeps the thread while a reply streams into it', async () => {
      useChatStreamStore.setState({
        sessionId: SESSION_ID,
        history: [asked, answered],
        reply: { status: 'streaming' },
      });
      serveSession(saved);

      const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(contents()).toEqual(['q1', 'a1']);
    });
  });

  it('clears the chat when the route leaves the session', async () => {
    useChatStreamStore.setState({
      sessionId: SESSION_ID,
      history: [{ id: 'm1', role: 'user', content: 'stale' }],
    });

    renderHookWithQueryClient(() => useChatSession(undefined));

    await waitFor(() => expect(chat().history).toEqual([]));
    expect(chat().sessionId).toBeUndefined();
  });

  it('drops the Run selected in another Session when a Session without Runs opens', async () => {
    useInspectorStore.setState({ selectedRunId: 'run-of-other' });
    useChatStreamStore.setState({ sessionId: 'other' });
    serveSession();

    const { rerender } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(useInspectorStore.getState().selectedRunId).toBeNull());

    useInspectorStore.setState({ selectedRunId: 'run-of-session' });
    rerender();
    expect(useInspectorStore.getState().selectedRunId).toBe('run-of-session');
  });

  it("selects the newest Run of the Session when it opens, replacing another Session's", async () => {
    useInspectorStore.setState({ selectedRunId: 'run-of-other' });
    useChatStreamStore.setState({ sessionId: 'other' });
    serveSession([
      aMessage('m1', SESSION_ID, 'user', 'q1'),
      { ...aMessage('m2', SESSION_ID, 'assistant', 'a1'), runId: 'run-old' },
      aMessage('m3', SESSION_ID, 'user', 'q2'),
      { ...aMessage('m4', SESSION_ID, 'assistant', 'a2'), runId: 'run-new' },
    ]);

    renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(useInspectorStore.getState().selectedRunId).toBe('run-new'));
  });

  it('selects a Run that ended without an answer', async () => {
    serveSession([
      aMessage('m1', SESSION_ID, 'user', 'q1'),
      { ...aMessage('m2', SESSION_ID, 'assistant', 'a1'), runId: 'run-old' },
      { ...aMessage('m3', SESSION_ID, 'user', 'q2'), unansweredRunId: 'run-failed' },
    ]);

    renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(useInspectorStore.getState().selectedRunId).toBe('run-failed'));
  });

  it('keeps the chat while a reply is still streaming', () => {
    useChatStreamStore.setState({
      reply: { status: 'streaming' },
      sessionId: SESSION_ID,
      history: [{ id: 'm1', role: 'user', content: 'in flight' }],
    });

    renderHookWithQueryClient(() => useChatSession(undefined));

    expect(chat().history).toHaveLength(1);
    expect(chat().sessionId).toBe(SESSION_ID);
  });

  it('drops the stopped note of the previous Session when another one opens', async () => {
    useChatStreamStore.setState({ reply: { status: 'stopped' }, sessionId: 'other' });
    serveSession([aMessage('m1', SESSION_ID, 'assistant', 'saved')]);

    renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(chat().sessionId).toBe(SESSION_ID));
    expect(chat().reply).toEqual(IDLE_REPLY);
  });

  it('stops following a reply in flight when another Session opens, whose composer is free', async () => {
    const reader = beginReply();
    useChatStreamStore.setState({ reply: { status: 'streaming' }, sessionId: 'other' });
    serveSession([aMessage('m1', SESSION_ID, 'assistant', 'saved')]);

    renderHookWithQueryClient(() => useChatSession(SESSION_ID));

    await waitFor(() => expect(chat().sessionId).toBe(SESSION_ID));
    expect(reader.aborted).toBe(true);
    expect(chat().reply).toEqual(IDLE_REPLY);
  });

  describe('the composer Model', () => {
    const reply = (id: string, model: string | null) => ({
      ...aMessage(id, SESSION_ID, 'assistant', id),
      model,
    });
    const selected = () => useModelStore.getState().selectedModel;

    it('swaps to the Model the Session last used when it loads', async () => {
      serveSession([reply('a1', 'gpt-4o'), reply('a2', 'gpt-4.1'), reply('a3', null)]);

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(selected()).toBe('gpt-4.1'));
    });

    it('keeps the pick when the Session recorded no Model', async () => {
      serveSession([reply('a1', null), reply('a2', null)]);

      const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(selected()).toBe('gpt-4o-mini');
    });

    it('keeps a pick made after the load when the Messages refetch', async () => {
      serveSession([reply('a1', 'gpt-4.1')]);
      const queryClient = createTestQueryClient();
      renderHookWithQueryClient(() => useChatSession(SESSION_ID), { queryClient });
      await waitFor(() => expect(selected()).toBe('gpt-4.1'));

      useModelStore.setState({ selectedModel: 'gpt-5.1' });
      await queryClient.invalidateQueries({
        queryKey: getListMessagesQueryKey({ sessionId: SESSION_ID }),
      });

      expect(selected()).toBe('gpt-5.1');
    });

    it('leaves the pick alone on a new chat', () => {
      useModelStore.setState({ selectedModel: 'gpt-5.1' });

      renderHookWithQueryClient(() => useChatSession(undefined));

      expect(selected()).toBe('gpt-5.1');
    });
  });

  describe('the composer Parameters', () => {
    const parameters = () => useModelStore.getState().parameters;

    it('are the ones the Session holds once it loads, in place of the last draft’s', async () => {
      useModelStore.setState({ parameters: { effort: 'low' } });
      serveSession([], null, { effort: 'high' });

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));

      await waitFor(() => expect(parameters()).toEqual({ effort: 'high' }));
    });

    it('wait for the Session to be read again when its cached copy is stale', async () => {
      const queryClient = createTestQueryClient();
      serveSession([], null, {});
      const { unmount } = renderHookWithQueryClient(() => useSessionDetail(SESSION_ID), {
        queryClient,
      });
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      unmount();
      // Sent with an effort, then left before the Session was read again.
      const key = getGetSessionQueryKey(SESSION_ID);
      await queryClient.invalidateQueries({ queryKey: key });
      const { promise: held, resolve: release } = Promise.withResolvers<void>();
      const saved = queryClient.getQueryData<SessionDetail>(key);
      server.use(
        http.get(API_ROUTE.session, async () => {
          await held;
          return HttpResponse.json({ ...saved, parameters: { effort: 'high' } });
        }),
      );

      const { result } = renderHookWithQueryClient(() => useChatSession(SESSION_ID), {
        queryClient,
      });
      await waitFor(() => expect(queryClient.isFetching()).toBe(1));
      expect(result.current.isLoading).toBe(true);
      release();

      await waitFor(() => expect(chat().sessionId).toBe(SESSION_ID));
      expect(parameters()).toEqual({ effort: 'high' });
    });

    it('are unset for a Session read from a server that does not send them yet', async () => {
      const { promise: read, resolve: markRead } = Promise.withResolvers<void>();
      serveSession([]);
      server.use(
        http.get(API_ROUTE.session, () => {
          markRead();
          return HttpResponse.json({ id: SESSION_ID, replyMode: 'direct', activeStreamId: null });
        }),
      );

      renderHookWithQueryClient(() => useChatSession(SESSION_ID));
      await read;

      await waitFor(() => expect(chat().sessionId).toBe(SESSION_ID));
      expect(parameters()).toEqual({});
    });

    it('start unset on a new chat, since they belong to the Session left behind', async () => {
      useChatStreamStore.setState({ sessionId: SESSION_ID });
      useModelStore.setState({ parameters: { effort: 'max' } });

      renderHookWithQueryClient(() => useChatSession(undefined));

      await waitFor(() => expect(parameters()).toEqual({}));
    });
  });
});
