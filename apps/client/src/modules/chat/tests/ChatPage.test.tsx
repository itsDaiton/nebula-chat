import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCreateSessionMockHandler,
  getGetSessionMockHandler,
  getListSessionsMockHandler,
  getRestoreSessionMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import {
  getGetMessageAllowanceMockHandler,
  getGetSpendAllowanceMockHandler,
  getSendMessageMockHandler,
} from '@/libs/api/generated/chat/chat.msw';
import { getGetRunMockHandler } from '@/libs/api/generated/runs/runs.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import { createQueryClient } from '@/libs/api/queryClient';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { IDLE_REPLY, isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { useRunCardStore } from '@/modules/chat/stores/useRunCardStore';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { toast as sonner } from 'sonner';
import { resources } from '@/resources';
import { renderRoute } from '@/test/renderRoute';
import { API_ROUTE, mockApiError } from '@/test/api';
import { aMeteredAllowance } from '@/test/allowance';
import { aRun, aStep } from '@/test/runs';
import { aSession, holdSession, mockGetSession } from '@/test/auth';
import { effortCatalog } from '@/test/models';
import { mockOpenReplyStream, mockReplyStream, sseFrame, stepUuid } from '@/test/chat';
import { server } from '@/test/msw';
import { stubWebSocket } from '@/test/webSocket';

vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'light', toggleThemeMode: vi.fn() }),
}));

const layout = vi.hoisted(() => ({ isDesktop: true }));
vi.mock('@/shared/hooks/useIsDesktop', () => ({ useIsDesktop: () => layout.isDesktop }));

const SESSION_ID = '11111111-1111-4111-8111-111111111111';

const aChatSession = (id: string, title: string) => ({
  id,
  title,
  createdAt: '2026-06-15T11:00:00.000Z',
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
});

const aMessage = (id: string, role: string, content: string) => ({
  id,
  sessionId: SESSION_ID,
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
  createdAt: '2026-06-15T11:00:00.000Z',
});

const serveSessions = (...sessions: ReturnType<typeof aChatSession>[]) =>
  server.use(getListSessionsMockHandler({ sessions, nextCursor: null, hasMore: false }));

const renderPage = (path = '/') => renderRoute(path);

beforeEach(() => {
  vi.restoreAllMocks();
  useModelStore.setState({ selectedModel: 'gpt-4o-mini', parameters: {} });
  useRunCardStore.setState({ expanded: {} });
  serveSessions();
  server.use(
    mockGetSession(aSession()),
    getGetSessionMockHandler({
      ...aChatSession(SESSION_ID, 'Chat'),
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
    getListMessagesMockHandler([]),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );
  useMessageStore.setState({ message: '' });
  useRunModeStore.setState({ isRunMode: false });
  useInspectorStore.getState().restoreRun(null);
  useChatStreamStore.setState({
    history: [],
    reply: IDLE_REPLY,
    sessionId: undefined,
    streamId: null,
    cancelledRunId: null,
  });
});

// A reply still in flight would land in the next test's store and block its composer.
afterEach(() =>
  waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false)),
);

describe('ChatPage', () => {
  it('renders the messages of an open session', async () => {
    server.use(
      getListMessagesMockHandler([
        aMessage('m1', 'user', 'a question'),
        aMessage('m2', 'assistant', 'an answer'),
      ]),
    );

    await renderPage(`/s/${SESSION_ID}`);

    expect(await screen.findByText('a question', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('an answer')).toBeInTheDocument();
  });

  it('shows how each loaded reply was made, and nothing for user and older Messages', async () => {
    const reply = (id: string, meta: object) => ({ ...aMessage(id, 'assistant', id), ...meta });
    server.use(
      getListMessagesMockHandler([
        aMessage('m1', 'user', 'a question'),
        reply('direct', { model: 'gpt-4.1', estimatedCostUsd: 0.0123 }),
        reply('replay', { model: 'gpt-4.1', estimatedCostUsd: 0, cached: true }),
        reply('run', { runId: 'run-1', estimatedCostUsd: 0.5 }),
        reply('legacy', {}),
      ]),
    );

    await renderPage(`/s/${SESSION_ID}`);

    await screen.findByText('direct');
    await screen.findAllByText('GPT-4.1');
    const rows = Object.fromEntries(
      ['m1', 'direct', 'replay', 'run', 'legacy'].map((id) => {
        const text = id === 'm1' ? 'a question' : id;
        const row = screen.getByText(text).closest('.group\\/message');
        return [id, row?.querySelector('[data-slot="message-meta-row"]')?.textContent ?? ''];
      }),
    );
    expect(rows.direct).toContain('GPT-4.1');
    expect(rows.direct).toContain(resources.chat.meta.cost('$0.01'));
    expect(rows.replay).toContain(resources.chat.meta.cost('$0.00'));
    expect(rows.run).toContain(resources.chat.meta.run);
    expect(rows.run).not.toContain('GPT-4.1');
    expect(rows.legacy).not.toMatch(/~\$|GPT/);
    expect(rows.m1).not.toMatch(/~\$|GPT/);
  });

  it('re-attaches to a reply still streaming when the session is opened mid-reply', async () => {
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    let opened: unknown;
    server.use(
      getGetSessionMockHandler({
        ...aChatSession(SESSION_ID, 'Chat'),
        activeStreamId: STREAM_ID,
        activeRunId: null,
        waitingRun: null,
      }),
      getListMessagesMockHandler([aMessage('m1', 'user', 'what is 2+2?')]),
      http.get(API_ROUTE.replyStream, ({ params }) => {
        opened = params['streamId'];
        return new HttpResponse(
          sseFrame('token', { token: 'Two plus two' }, '1-1') +
            sseFrame('token', { token: ' is four' }, '1-2') +
            sseFrame('end', {}, '1-3'),
          { headers: { 'Content-Type': 'text/event-stream' } },
        );
      }),
    );

    await renderPage(`/s/${SESSION_ID}`);

    expect(
      await screen.findByText('Two plus two is four', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('what is 2+2?')).toBeInTheDocument();
    expect(opened).toBe(STREAM_ID);
  });

  it('surfaces a session load failure inline and through a toast', async () => {
    const toast = vi.spyOn(sonner, 'error');
    server.use(
      mockApiError('get', API_ROUTE.session, 404, {
        success: false,
        error: 'NotFound',
        message: 'Session not found',
      }),
    );

    await renderPage(`/s/${SESSION_ID}`);

    expect(
      await screen.findByText(resources.sessions.single.error, {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Session not found', { selector: 'p' })).toBeInTheDocument();
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(resources.errors.title, {
      id: 'Session not found',
      description: 'Session not found',
    });
  });

  it('shows a session created by a reply in the sidebar without a refresh', async () => {
    let created = false;
    server.use(
      getListSessionsMockHandler(() => ({
        sessions: created ? [aChatSession(SESSION_ID, 'Brand new chat')] : [],
        nextCursor: null,
        hasMore: false,
      })),
      getCreateSessionMockHandler(() => {
        created = true;
        return {
          id: SESSION_ID,
          title: 'Brand new chat',
          createdAt: '2026-10-20T00:00:00.000Z',
          archived: false,
          archivedAt: null,
          messageCount: 0,
          replyMode: 'direct' as const,
          mock: false,
          parameters: {},
        };
      }),
      getSendMessageMockHandler({
        messageId: '22222222-2222-4222-8222-222222222222',
        streamId: '33333333-3333-4333-8333-333333333333',
      }),
      mockReplyStream(sseFrame('token', { token: 'hi there' }), sseFrame('end', {})),
    );
    await renderPage();
    expect(await screen.findByText(resources.sessions.empty)).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole('textbox', { name: resources.chat.composer.label }),
      'hello{Enter}',
    );

    expect(await screen.findByText('Brand new chat')).toBeInTheDocument();
  });

  it('adds a newline on Shift+Enter and sends on Enter', async () => {
    let sends = 0;
    server.use(
      getCreateSessionMockHandler(aChatSession(SESSION_ID, 'hello')),
      getSendMessageMockHandler(() => {
        sends += 1;
        return {
          messageId: '22222222-2222-4222-8222-222222222222',
          streamId: '33333333-3333-4333-8333-333333333333',
        };
      }),
      mockReplyStream(sseFrame('token', { token: 'hi' }), sseFrame('end', {})),
    );
    await renderPage();
    const box = await screen.findByRole('textbox', { name: resources.chat.composer.label });

    await userEvent.type(box, 'one{Shift>}{Enter}{/Shift}two');

    expect(box).toHaveValue('one\ntwo');
    expect(sends).toBe(0);

    await userEvent.type(box, '{Enter}');

    await waitFor(() => expect(sends).toBe(1));
  });

  it('keeps the same composer mounted when the thread replaces the empty state', async () => {
    // A remount unsubscribes the allowance footer, which cancels the allowance check the send is awaiting.
    server.use(
      getCreateSessionMockHandler(aChatSession(SESSION_ID, 'hello')),
      getSendMessageMockHandler({
        messageId: '22222222-2222-4222-8222-222222222222',
        streamId: '33333333-3333-4333-8333-333333333333',
      }),
      mockReplyStream(sseFrame('token', { token: 'hi' }), sseFrame('end', {})),
    );
    await renderPage();
    const box = await screen.findByRole('textbox', { name: resources.chat.composer.label });

    await userEvent.type(box, 'hello{Enter}');
    expect(await screen.findByText('hello')).toBeInTheDocument();

    expect(box).toBeInTheDocument();
  });

  it('keeps the thread and composer on screen while the Session of a new chat loads', async () => {
    let loadMessages = () => {};
    const held = new Promise<void>((resolve) => {
      loadMessages = resolve;
    });
    server.use(
      getCreateSessionMockHandler(aChatSession(SESSION_ID, 'hello')),
      getSendMessageMockHandler({
        messageId: '22222222-2222-4222-8222-222222222222',
        streamId: '33333333-3333-4333-8333-333333333333',
      }),
      mockReplyStream(sseFrame('token', { token: 'hi there' }), sseFrame('end', {})),
      getListMessagesMockHandler(async () => {
        await held;
        return [
          aMessage('22222222-2222-4222-8222-222222222222', 'user', 'hello'),
          aMessage('33333333-3333-4333-8333-333333333333', 'assistant', 'hi there'),
        ];
      }),
    );
    const { router } = await renderPage();
    const box = await screen.findByRole('textbox', { name: resources.chat.composer.label });
    await userEvent.type(box, 'hello{Enter}');
    const reply = await screen.findByText('hi there');
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${SESSION_ID}`));

    // Longer than the router waits before it shows a route as pending.
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(screen.queryByText(resources.routing.loading)).not.toBeInTheDocument();
    expect(reply).toBeVisible();

    loadMessages();
    await waitFor(() => expect(router.state.status).toBe('idle'));
    expect(reply).toBeInTheDocument();
    expect(box).toHaveFocus();
  });

  it('retries a Session that fails to load once after it is picked in the sidebar', async () => {
    let failures = 1;
    serveSessions(aChatSession(SESSION_ID, 'Picked chat'));
    server.use(
      http.get(API_ROUTE.session, async () => {
        // Past the router's 150 ms wait, so the page is up while this attempt is still out.
        await delay(300);
        if (failures-- > 0) return HttpResponse.json({ error: 'Unavailable' }, { status: 503 });
        return HttpResponse.json({
          ...aChatSession(SESSION_ID, 'Picked chat'),
          activeStreamId: null,
          activeRunId: null,
          waitingRun: null,
        });
      }),
      getListMessagesMockHandler([aMessage('m1', 'user', 'a question')]),
    );
    await renderRoute('/', { queryClient: createQueryClient() });

    await userEvent.click(await screen.findByRole('link', { name: /Picked chat/ }));

    expect(await screen.findByText('a question', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByText(resources.sessions.single.error)).not.toBeInTheDocument();
  });

  it('keeps a message typed while a Session loads, and sends it only once that Session is open', async () => {
    const sentTo: unknown[] = [];
    let loadMessages = () => {};
    const held = new Promise<void>((resolve) => {
      loadMessages = resolve;
    });
    serveSessions(aChatSession(SESSION_ID, 'Picked chat'));
    server.use(
      getCreateSessionMockHandler(() => {
        sentTo.push('a new Session');
        return aChatSession(SESSION_ID, 'hello');
      }),
      getSendMessageMockHandler(({ params }) => {
        sentTo.push(params.sessionId);
        return {
          messageId: '22222222-2222-4222-8222-222222222222',
          streamId: '33333333-3333-4333-8333-333333333333',
        };
      }),
      mockReplyStream(sseFrame('token', { token: 'hi' }), sseFrame('end', {})),
      getListMessagesMockHandler(async () => {
        await held;
        return [aMessage('m1', 'user', 'a question')];
      }),
    );
    const { router } = await renderPage();
    const box = await screen.findByRole('textbox', { name: resources.chat.composer.label });
    await userEvent.click(await screen.findByRole('link', { name: /Picked chat/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${SESSION_ID}`));

    await userEvent.type(box, 'hello{Enter}');
    // As while a reply streams, Enter is a newline when the message cannot be sent.
    expect(box).toHaveValue('hello\n');

    loadMessages();
    await screen.findByText('a question');
    expect(box).toHaveValue('hello\n');
    expect(sentTo).toEqual([]);

    await userEvent.type(box, '{Enter}');
    await waitFor(() => expect(sentTo).toEqual([SESSION_ID]));
  });

  it('focuses the composer when a new chat is started from an open Session', async () => {
    server.use(getListMessagesMockHandler([aMessage('m1', 'user', 'a question')]));
    await renderPage(`/s/${SESSION_ID}`);
    await screen.findByText('a question', {}, { timeout: 3000 });

    await userEvent.click(
      within(screen.getByRole('navigation')).getByRole('button', { name: /New chat/ }),
    );

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: resources.chat.composer.label })).toHaveFocus(),
    );
    expect(screen.queryByText('a question')).not.toBeInTheDocument();
  });

  describe('Runs', () => {
    const RUN_ID = '55555555-5555-4555-8555-555555555555';
    const STREAM_ID = '33333333-3333-4333-8333-333333333333';
    const { run: text } = resources.chat;

    const stepStarted = (stepId: string, label: string, over: Record<string, unknown> = {}) =>
      sseFrame('step-started', {
        stepId: stepUuid(stepId),
        attempt: 1,
        phase: 'intake',
        agent: 'language',
        label,
        turn: 0,
        parentStepId: null,
        ...over,
      });

    const aPartialRun = () =>
      mockReplyStream(
        stepStarted('s1', 'Detecting the language'),
        stepStarted('s2', 'Summarising the Session', { agent: 'session' }),
        sseFrame('step-finished', { stepId: stepUuid('s1'), status: 'failed' }),
        sseFrame('step-finished', { stepId: stepUuid('s2'), status: 'completed' }),
        stepStarted('s3', 'Writing the answer', { phase: 'output', agent: 'output' }),
        sseFrame('token', { token: 'Keep BullMQ.' }),
        sseFrame('step-finished', { stepId: stepUuid('s3'), status: 'completed' }),
        sseFrame('run-finished', { runId: RUN_ID, status: 'partial' }),
        sseFrame('end', {}),
      );

    // Which Reply mode the Session under test has: the server, not the send, decides if a send starts a Run.
    let runSession = false;
    beforeEach(() => {
      runSession = false;
    });

    // Every send the page makes, in order.
    const serveSends = () => {
      const sent: unknown[] = [];
      server.use(
        getSendMessageMockHandler(async ({ request }) => {
          const body = (await request.json()) as { content: string };
          sent.push(body);
          return {
            messageId: '22222222-2222-4222-8222-222222222222',
            streamId: STREAM_ID,
            ...(runSession ? { runId: RUN_ID } : {}),
          };
        }),
      );
      return sent;
    };

    const composer = () => screen.getByRole('textbox', { name: resources.chat.composer.label });
    // The Inspector's Run view carries the same name, so the toggle is found in the composer.
    const runToggle = () =>
      within(composer().closest('form')!).getByRole('button', { name: text.label });
    const modelPicker = () =>
      within(composer().closest('form')!).queryByRole('button', { name: /gpt-4o.mini/i });

    // The Run's stream events refetch it, and an unhandled request would fail whichever test is running.
    const serveRunReads = () =>
      server.use(getGetRunMockHandler(aRun({ id: RUN_ID })), getGetSpendAllowanceMockHandler());

    // A Run that ended collapses to one line; its Steps open from the chevron.
    const expandCard = async () => {
      await userEvent.click(
        await screen.findByRole('button', { name: text.expand }, { timeout: 3000 }),
      );
      return screen.getByRole('region', { name: text.progress });
    };

    // A new chat's first send creates a Run Session; reading it back names that mode.
    const serveRunSession = () => {
      runSession = true;
      server.use(
        getCreateSessionMockHandler({
          ...aChatSession(SESSION_ID, 'keep BullMQ?'),
          replyMode: 'run',
          mock: false,
        }),
        getGetSessionMockHandler({
          ...aChatSession(SESSION_ID, 'keep BullMQ?'),
          replyMode: 'run',
          mock: false,
          activeStreamId: null,
          activeRunId: null,
          waitingRun: null,
        }),
      );
    };

    it('starts a Run Session from a new chat, then shows its mode read-only for every later message', async () => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      const sent = serveSends();
      serveRunSession();
      serveRunReads();
      server.use(aPartialRun());
      await renderPage();
      await screen.findByRole('textbox', { name: resources.chat.composer.label });

      expect(modelPicker()).toBeInTheDocument();
      await userEvent.click(runToggle());
      expect(runToggle()).toHaveAttribute('aria-pressed', 'true');
      expect(modelPicker()).not.toBeInTheDocument();

      await userEvent.type(composer(), 'keep BullMQ?{Enter}');

      await screen.findByRole('region', { name: text.progress });
      expect(await screen.findByText('Keep BullMQ.')).toBeInTheDocument();
      const expanded = await expandCard();
      const rows = within(expanded)
        .getAllByRole('listitem')
        .map((row) => [row.textContent, within(row).getByRole('img').getAttribute('aria-label')]);
      expect(rows).toEqual([
        ['Detecting the languageFailed', 'Failed'],
        ['Summarising the Session', 'Completed'],
        ['Writing the answeroutput', 'Completed'],
      ]);
      expect(within(expanded).getByText('Partial')).toBeInTheDocument();
      expect(
        screen.getByText(resources.runs.end.agentFailed('Detecting the language', 'language'), {
          exact: false,
        }),
      ).toBeInTheDocument();
      expect(runToggle()).toHaveAttribute('aria-pressed', 'true');
      expect(runToggle()).toHaveAttribute('aria-disabled', 'true');
      expect(modelPicker()).not.toBeInTheDocument();
      await userEvent.hover(runToggle());
      expect(await screen.findByText(text.locked)).toBeInTheDocument();

      await userEvent.type(composer(), 'and now?{Enter}');

      await waitFor(() => expect(sent).toHaveLength(2));
      expect(sent).toMatchObject([{ content: 'keep BullMQ?' }, { content: 'and now?' }]);
    });

    it('lets a Registered user who has not verified their email start a Run', async () => {
      await holdSession({ isAnonymous: false, emailVerified: false });
      const sent = serveSends();
      serveRunSession();
      server.use(aPartialRun(), getGetMessageAllowanceMockHandler(aMeteredAllowance(4)));
      await renderPage();
      await screen.findByText('4 of 10 messages left');

      await userEvent.click(runToggle());
      await userEvent.type(composer(), 'keep BullMQ?{Enter}');

      await waitFor(() => expect(sent).toMatchObject([{ content: 'keep BullMQ?' }]));
    });

    it('never sends a Run for a Guest, whose toggle explains that registering unlocks it', async () => {
      await holdSession({ isAnonymous: true });
      const sent = serveSends();
      server.use(mockReplyStream(sseFrame('end', {})));
      // Run mode left on by a Registered user who then signed out.
      useRunModeStore.setState({ isRunMode: true });
      await renderPage(`/s/${SESSION_ID}`);
      await screen.findByRole('textbox', { name: resources.chat.composer.label });

      expect(runToggle()).toHaveAttribute('aria-disabled', 'true');
      await userEvent.hover(runToggle());
      expect(await screen.findByRole('dialog')).toHaveTextContent(text.guest);

      await userEvent.type(composer(), 'hello{Enter}');

      await waitFor(() => expect(sent).toMatchObject([{ content: 'hello' }]));
    });

    it('reports a refused Run and keeps what the user typed', async () => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      const toast = vi.spyOn(sonner, 'error');
      server.use(
        mockApiError('post', API_ROUTE.sessions, 403, {
          success: false,
          error: 'Forbidden',
          message: 'Runs are for registered users.',
        }),
      );
      await renderPage();
      await screen.findByRole('textbox', { name: resources.chat.composer.label });

      await userEvent.click(runToggle());
      await userEvent.type(composer(), 'keep BullMQ?{Enter}');

      await waitFor(() => expect(toast).toHaveBeenCalledWith('Runs are for registered users.'));
      expect(composer()).toHaveValue('keep BullMQ?');
    });

    const turnStep = (stepId: string, turn: number) =>
      stepStarted(stepId, 'Planning the work', {
        phase: 'orchestrator',
        agent: 'orchestrator',
        turn,
      });
    const delegate = (stepId: string, agent: string, label: string, turn: number, parent: string) =>
      stepStarted(stepId, label, {
        phase: 'delegate',
        agent,
        turn,
        parentStepId: stepUuid(parent),
      });
    const stepDone = (stepId: string, status = 'completed') =>
      sseFrame('step-finished', { stepId: stepUuid(stepId), status });

    // Intake, a turn of two delegates, a turn whose critic fails, then the answer starts.
    const orchestratedSteps = [
      stepStarted('s1', 'Detecting the language'),
      stepDone('s1'),
      turnStep('p1', 1),
      delegate('a1', 'analyst', 'Analysing', 1, 'p1'),
      delegate('c1', 'critic', 'Reviewing', 1, 'p1'),
      stepDone('c1'),
      stepDone('a1'),
      stepDone('p1'),
      turnStep('p2', 2),
      delegate('c2', 'critic', 'Reviewing', 2, 'p2'),
      stepDone('c2', 'failed'),
      stepDone('p2'),
      stepStarted('out', 'Writing the answer', { phase: 'output', agent: 'output' }),
      sseFrame('token', { token: 'Keep BullMQ' }),
    ];

    const groupRows = (progress: HTMLElement, name: string) =>
      within(within(progress).getByRole('region', { name }))
        .getAllByRole('listitem')
        .map((row) => [row.textContent, within(row).getByRole('img').getAttribute('aria-label')]);

    const sendRun = async () => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      serveSends();
      serveRunSession();
      serveRunReads();
      await renderPage();
      await screen.findByRole('textbox', { name: resources.chat.composer.label });
      await userEvent.click(runToggle());
      await userEvent.type(composer(), 'keep BullMQ?{Enter}');
      return screen.findByRole('region', { name: text.progress });
    };

    it('groups a Run by Orchestrator turn, with each delegate under its turn, and says why it ended partial', async () => {
      server.use(
        mockReplyStream(
          ...orchestratedSteps,
          stepDone('out'),
          sseFrame('run-finished', { runId: RUN_ID, status: 'partial' }),
          sseFrame('end', {}),
        ),
      );

      await sendRun();

      expect(await screen.findByText('Keep BullMQ')).toBeInTheDocument();
      const progress = await expandCard();
      expect(
        within(progress)
          .getAllByRole('region')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(['Intake', 'Turn 1', 'Turn 2', 'Answer']);
      expect(groupRows(progress, 'Turn 1')).toEqual([
        ['Planning the workorchestrator', 'Completed'],
        ['Analysinganalyst', 'Completed'],
        ['Reviewingcritic', 'Completed'],
      ]);
      expect(groupRows(progress, 'Turn 2')).toEqual([
        ['Planning the workorchestrator', 'Completed'],
        ['ReviewingcriticFailed', 'Failed'],
      ]);
      expect(within(progress).queryByRole('note')).not.toBeInTheDocument();
      expect(within(screen.getByRole('main')).getByRole('note')).toHaveTextContent(
        'Partial answer. Reviewing (critic) failed in turn 2, so the answer was written without it.',
      );
    });

    it('stops a Run from the composer, keeping its Steps and the answer so far, and says it was cancelled', async () => {
      let endIt: () => void = () => undefined;
      server.use(
        http.get(API_ROUTE.replyStream, () => {
          const encoder = new TextEncoder();
          return new HttpResponse(
            new ReadableStream({
              start(controller) {
                controller.enqueue(encoder.encode(orchestratedSteps.join('')));
                endIt = () => {
                  controller.enqueue(
                    encoder.encode(
                      sseFrame('run-finished', { runId: RUN_ID, status: 'cancelled' }) +
                        sseFrame('end', { reason: 'cancelled' }),
                    ),
                  );
                  controller.close();
                };
              },
            }),
            { headers: { 'Content-Type': 'text/event-stream' } },
          );
        }),
        http.post(`${API_ROUTE.replyStream}/cancel`, () => {
          endIt();
          return new HttpResponse(null, { status: 204 });
        }),
      );
      await sendRun();
      expect(await screen.findByText('Keep BullMQ')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: resources.chat.stopReply }));

      const stopped = await expandCard();
      expect(within(stopped).getByRole('note')).toHaveTextContent(
        'Run cancelled. It was stopped before it finished. The Steps it had completed are kept.',
      );
      expect(screen.getByText('Keep BullMQ')).toBeInTheDocument();
      expect(within(stopped).getByText('Cancelled')).toBeInTheDocument();
      expect(groupRows(stopped, 'Turn 1')).toHaveLength(3);
      expect(groupRows(stopped, 'Answer')).toEqual([
        ['Writing the answeroutput', resources.runs.stepUnfinished],
      ]);
    });

    it('keeps a saved Run as its card, collapsed, after leaving the Session and coming back', async () => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      serveRunReads();
      server.use(
        getListMessagesMockHandler([
          aMessage('m1', 'user', 'keep BullMQ?'),
          { ...aMessage('m2', 'assistant', 'Keep BullMQ.'), runId: RUN_ID },
        ]),
      );
      const { router } = await renderPage(`/s/${SESSION_ID}`);
      const card = () =>
        screen.findByRole('button', { name: /^Run\s*Partial\s*9 Steps in 41\.2s$/ });
      await card();

      await router.navigate({ to: '/' });
      await router.navigate({ to: '/s/$id', params: { id: SESSION_ID } });

      expect(await card()).toBeInTheDocument();
      expect(
        within(screen.getByRole('region', { name: text.progress })).queryByRole('listitem'),
      ).not.toBeInTheDocument();
    });

    it('shows a Run that failed before it answered as its card with the reason, after a reload', async () => {
      server.use(
        getGetRunMockHandler(
          aRun({
            id: RUN_ID,
            status: 'failed',
            steps: [
              aStep('plan-1', 'orchestrator', 'orchestrator', 3, {
                status: 'failed',
                error: { success: false, error: 'Unavailable', message: 'The provider timed out.' },
              }),
            ],
          }),
        ),
        getListMessagesMockHandler([
          { ...aMessage('m1', 'user', 'keep BullMQ?'), unansweredRunId: RUN_ID },
        ]),
      );

      await renderPage(`/s/${SESSION_ID}`);

      const card = await screen.findByRole('region', { name: text.progress });
      expect(await within(card).findByText('The provider timed out.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: resources.chat.meta.regenerate })).toBeVisible();
      // There is no answer to copy.
      expect(screen.queryByRole('button', { name: resources.common.copy })).not.toBeInTheDocument();
    });

    it('replays the Steps of a Run still in flight when its Session is opened into its card', async () => {
      serveRunReads();
      server.use(
        getGetSessionMockHandler({
          ...aChatSession(SESSION_ID, 'Chat'),
          activeStreamId: STREAM_ID,
          activeRunId: null,
          waitingRun: null,
        }),
        getListMessagesMockHandler([aMessage('m1', 'user', 'keep BullMQ?')]),
        aPartialRun(),
      );

      await renderPage(`/s/${SESSION_ID}`);

      expect(await screen.findByText('Keep BullMQ.', {}, { timeout: 3000 })).toBeInTheDocument();
      const progress = await expandCard();
      expect(within(progress).getByText('Writing the answer')).toBeInTheDocument();
      expect(within(progress).getByText('Detecting the language')).toBeInTheDocument();
    });

    it('shows a Run still working when its page is reloaded, before the Run has ended', async () => {
      const stream = mockOpenReplyStream(
        stepStarted('s1', 'Detecting the language'),
        sseFrame('step-finished', { stepId: stepUuid('s1'), status: 'completed' }),
        stepStarted('s2', 'Summarising the Session', { agent: 'session' }),
      );
      serveRunReads();
      server.use(
        getGetSessionMockHandler({
          ...aChatSession(SESSION_ID, 'Chat'),
          replyMode: 'run',
          mock: false,
          activeStreamId: STREAM_ID,
          activeRunId: RUN_ID,
          waitingRun: null,
        }),
        getListMessagesMockHandler([aMessage('m1', 'user', 'keep BullMQ?')]),
        stream.handler,
      );

      await renderPage(`/s/${SESSION_ID}`);

      const progress = await screen.findByRole(
        'region',
        { name: text.progress },
        { timeout: 3000 },
      );
      expect(within(progress).getByText('Detecting the language')).toBeInTheDocument();
      expect(useInspectorStore.getState().selectedRunId).toBe(RUN_ID);

      stream.finish(
        sseFrame('run-finished', { runId: RUN_ID, status: 'completed' }),
        sseFrame('end', {}),
      );
    });
  });

  describe('a Run waiting on a Clarifying question', () => {
    const RUN_ID = '55555555-5555-4555-8555-555555555555';
    const QUESTION_STREAM_ID = '33333333-3333-4333-8333-333333333333';
    const ANSWER_STREAM_ID = '88888888-8888-4888-8888-888888888888';
    const { clarify } = resources.chat;

    const serveSession = (waiting: boolean) =>
      server.use(
        getGetSessionMockHandler({
          ...aChatSession(SESSION_ID, 'Trip'),
          replyMode: 'run',
          mock: false,
          activeStreamId: null,
          activeRunId: null,
          waitingRun: waiting
            ? { id: RUN_ID, streamId: QUESTION_STREAM_ID, stepsCompleted: 4 }
            : null,
        }),
      );

    const composer = () => screen.getByRole('textbox', { name: resources.chat.composer.label });
    const runToggle = () =>
      within(composer().closest('form')!).getByRole('button', { name: resources.chat.run.label });

    const openWaitingSession = async () => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      serveSession(true);
      server.use(
        getListMessagesMockHandler([
          aMessage('m1', 'user', 'Plan me a trip'),
          { ...aMessage('m2', 'assistant', 'Which month are you going?'), runId: RUN_ID },
        ]),
      );
      await renderPage(`/s/${SESSION_ID}`);
      return screen.findByText(clarify.label);
    };

    it('shows the question, that the Run waits for the answer, and how many Steps it has done', async () => {
      await openWaitingSession();

      expect(screen.getByText('Which month are you going?')).toBeInTheDocument();
      expect(screen.getByRole('region', { name: resources.chat.run.progress })).toHaveTextContent(
        'RunWaiting for you4 Steps done',
      );
      expect(screen.getByText(clarify.waitingNote)).toBeInTheDocument();
      expect(screen.getByText(clarify.answerHint)).toBeInTheDocument();
    });

    it('takes the next message as the answer: no Run toggle, and no Model to pick', async () => {
      await openWaitingSession();

      expect(runToggle()).toHaveAttribute('aria-disabled', 'true');
      expect(
        within(composer().closest('form')!).queryByRole('button', { name: /gpt-4o.mini/i }),
      ).not.toBeInTheDocument();
    });

    it('cancels the waiting Run on its question stream, and stops asking', async () => {
      const cancelled: string[] = [];
      server.use(
        http.post(`${API_ROUTE.replyStream}/cancel`, ({ params }) => {
          cancelled.push(String(params.streamId));
          return new HttpResponse(null, { status: 204 });
        }),
      );
      await openWaitingSession();

      await userEvent.click(screen.getByRole('button', { name: clarify.cancel }));

      await waitFor(() => expect(screen.queryByText(clarify.answerHint)).not.toBeInTheDocument());
      expect(cancelled).toEqual([QUESTION_STREAM_ID]);
      expect(screen.queryByText(clarify.waitingNote)).not.toBeInTheDocument();
      expect(screen.getByText('Which month are you going?')).toBeInTheDocument();
      // The Session keeps its Reply mode after the Run is cancelled.
      expect(runToggle()).toHaveAttribute('aria-disabled', 'true');
    });

    it('sends the next message as the answer and shows the resumed Run, no longer waiting', async () => {
      const sent: unknown[] = [];
      server.use(
        getSendMessageMockHandler(async ({ request }) => {
          sent.push(await request.json());
          serveSession(false);
          return {
            messageId: '22222222-2222-4222-8222-222222222222',
            streamId: ANSWER_STREAM_ID,
            runId: RUN_ID,
          };
        }),
        mockReplyStream(
          sseFrame('step-started', {
            stepId: stepUuid('out'),
            attempt: 1,
            phase: 'output',
            agent: 'output',
            label: 'Writing the answer',
            turn: 0,
            parentStepId: null,
          }),
          sseFrame('token', { token: 'Go in September.' }),
          sseFrame('step-finished', { stepId: stepUuid('out'), status: 'completed' }),
          sseFrame('run-finished', { runId: RUN_ID, status: 'completed' }),
          sseFrame('end', {}),
        ),
      );
      await openWaitingSession();

      await userEvent.type(composer(), 'Mid-September{Enter}');

      expect(await screen.findByText('Go in September.')).toBeInTheDocument();
      expect(sent).toMatchObject([{ content: 'Mid-September' }]);
      await waitFor(() => expect(screen.queryByText(clarify.answerHint)).not.toBeInTheDocument());
      expect(screen.queryByText(clarify.waitingNote)).not.toBeInTheDocument();
      expect(screen.getByText('Which month are you going?')).toBeInTheDocument();
    });
  });

  it('keeps a new chat on screen, at its Session, when stopping its first reply fails', async () => {
    server.use(
      getCreateSessionMockHandler(aChatSession(SESSION_ID, 'hello')),
      getSendMessageMockHandler({
        messageId: '22222222-2222-4222-8222-222222222222',
        streamId: '33333333-3333-4333-8333-333333333333',
      }),
      http.get(
        API_ROUTE.replyStream,
        () =>
          new HttpResponse(
            new ReadableStream({
              start: (controller) =>
                controller.enqueue(
                  new TextEncoder().encode(sseFrame('token', { token: 'half an answer' })),
                ),
            }),
            { headers: { 'Content-Type': 'text/event-stream' } },
          ),
      ),
      mockApiError('post', `${API_ROUTE.replyStream}/cancel`, 503),
    );
    const { router } = await renderPage();
    await userEvent.type(
      await screen.findByRole('textbox', { name: resources.chat.composer.label }),
      'hello{Enter}',
    );
    await screen.findByText('half an answer');

    await userEvent.click(screen.getByRole('button', { name: resources.chat.stopReply }));

    await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${SESSION_ID}`));
    expect(screen.getByText('half an answer')).toBeInTheDocument();
  });

  it('says why the first send of a new chat was refused, and keeps its text and its effort', async () => {
    const composer = () => screen.getByRole('textbox', { name: resources.chat.composer.label });
    const reason = 'The Model gpt-6-luna does not take the effort asked for.';
    await holdSession({ isAnonymous: false, emailVerified: true });
    server.use(
      getGetModelCatalogMockHandler(effortCatalog),
      getCreateSessionMockHandler(aChatSession(SESSION_ID, 'Refused')),
      mockApiError('post', API_ROUTE.sendMessage, 400, {
        success: false,
        error: 'InvalidParameter',
        message: reason,
      }),
    );
    useModelStore.setState({ selectedModel: 'gpt-6-luna', parameters: { effort: 'max' } });
    await renderPage();

    await userEvent.type(composer(), 'think hard{Enter}');

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(composer()).toHaveValue('think hard');
    expect(
      screen.getByRole('button', {
        name: resources.parameters.effortNow(resources.parameters.levels.max),
      }),
    ).toBeInTheDocument();
  });

  describe('when the first reply of a new chat fails', () => {
    const PROVIDER_ERROR = 'The model provider rejected the request';

    const serveFailedFirstReply = (onCreate = vi.fn()) => {
      server.use(
        getCreateSessionMockHandler(() => {
          onCreate();
          return aChatSession(SESSION_ID, 'hello');
        }),
        getSendMessageMockHandler({
          messageId: '22222222-2222-4222-8222-222222222222',
          streamId: '33333333-3333-4333-8333-333333333333',
        }),
        mockReplyStream(
          sseFrame('error', { success: false, error: 'Internal', message: PROVIDER_ERROR }),
          sseFrame('end', {}),
        ),
      );
      return onCreate;
    };

    it('keeps the message and shows the error where the reply would be, not the greeting', async () => {
      serveFailedFirstReply();
      await renderPage();

      await userEvent.type(
        await screen.findByRole('textbox', { name: resources.chat.composer.label }),
        'hello{Enter}',
      );

      expect(await screen.findByText(PROVIDER_ERROR)).toBeInTheDocument();
      expect(screen.getByText('hello', { selector: 'p, div, span' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: /^Good / })).not.toBeInTheDocument();
    });

    it('keeps the error once the Session it created has loaded', async () => {
      serveFailedFirstReply();
      server.use(
        getListMessagesMockHandler([
          aMessage('22222222-2222-4222-8222-222222222222', 'user', 'hello'),
        ]),
      );
      await renderPage();

      await userEvent.type(
        await screen.findByRole('textbox', { name: resources.chat.composer.label }),
        'hello{Enter}',
      );
      await screen.findByText(PROVIDER_ERROR);

      await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));
      expect(screen.getByText(PROVIDER_ERROR)).toBeInTheDocument();
      expect(screen.queryByText(resources.chat.emptySession)).not.toBeInTheDocument();
    });

    it('continues the Session the failed attempt created instead of starting another', async () => {
      const onCreate = serveFailedFirstReply();
      await renderPage();
      await userEvent.type(
        await screen.findByRole('textbox', { name: resources.chat.composer.label }),
        'hello{Enter}',
      );
      await screen.findByText(PROVIDER_ERROR);
      await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));

      await userEvent.type(
        screen.getByRole('textbox', { name: resources.chat.composer.label }),
        'again{Enter}',
      );

      expect(await screen.findByText('again')).toBeInTheDocument();
      await waitFor(() => expect(screen.getAllByText(PROVIDER_ERROR)).toHaveLength(2));
      expect(onCreate).toHaveBeenCalledTimes(1);
    });
  });

  describe('an archived Session', () => {
    const serveArchived = () =>
      server.use(
        getGetSessionMockHandler({
          ...aChatSession(SESSION_ID, 'Chat'),
          archived: true,
          archivedAt: '2026-06-16T11:00:00.000Z',
          messageCount: 0,
          replyMode: 'direct' as const,
          mock: false,
          activeStreamId: null,
          activeRunId: null,
          waitingRun: null,
        }),
        getListMessagesMockHandler([aMessage('m1', 'user', 'An old question')]),
      );

    it('reads without a composer, and offers Restore in its place', async () => {
      serveArchived();

      await renderPage(`/s/${SESSION_ID}`);

      expect(await screen.findByText('An old question')).toBeInTheDocument();
      expect(screen.getByText(resources.settings.archived.notice)).toBeInTheDocument();
      expect(screen.getByText(resources.settings.archived.bar)).toBeInTheDocument();
      expect(screen.getByRole('banner')).toHaveTextContent(resources.sessions.archivedMark);
      expect(screen.queryByLabelText(resources.chat.composer.label)).not.toBeInTheDocument();
    });

    it('brings the composer back once restored', async () => {
      serveArchived();
      server.use(
        getRestoreSessionMockHandler(() => {
          server.use(
            getGetSessionMockHandler({
              ...aChatSession(SESSION_ID, 'Chat'),
              activeStreamId: null,
              activeRunId: null,
              waitingRun: null,
            }),
          );
          return aChatSession(SESSION_ID, 'Chat');
        }),
      );
      await renderPage(`/s/${SESSION_ID}`);

      await userEvent.click(
        await screen.findByRole('button', { name: resources.settings.archived.restore }),
      );

      expect(await screen.findByLabelText(resources.chat.composer.label)).toBeInTheDocument();
      expect(screen.queryByText(resources.settings.archived.bar)).not.toBeInTheDocument();
    });
  });
});

describe('a reply sent from another tab', () => {
  const STREAM_ID = '33333333-3333-4333-8333-333333333333';
  const OTHER_ID = '44444444-4444-4444-8444-444444444444';
  const realWebSocket = globalThis.WebSocket;
  // Only this one: `unstubAllGlobals` would drop the stubs the test setup installs.
  afterEach(() => vi.stubGlobal('WebSocket', realWebSocket));

  const serveSession = (
    activeStreamId: string | null,
    ...messages: ReturnType<typeof aMessage>[]
  ) =>
    server.use(
      getGetSessionMockHandler({
        ...aChatSession(SESSION_ID, 'Chat'),
        activeStreamId,
        activeRunId: null,
        waitingRun: null,
      }),
      getListMessagesMockHandler(messages),
    );

  const asked = aMessage('m1', 'user', 'a question');
  const answered = aMessage('m2', 'assistant', 'an answer');
  const askedThere = aMessage('m3', 'user', 'asked in the other tab');

  const openSession = async () => {
    const live = stubWebSocket();
    serveSession(null, asked, answered);
    await renderPage(`/s/${SESSION_ID}`);
    await screen.findByText('an answer', {}, { timeout: 3000 });
    live.latest().open();
    const tell = (sessionId = SESSION_ID) =>
      live.latest().receive(JSON.stringify({ type: 'reply.changed', sessionId }));
    return { tell };
  };

  it('streams live into this one, once, and stays when it ends', async () => {
    const { tell } = await openSession();
    const stream = mockOpenReplyStream(sseFrame('token', { token: 'Written' }, '1-1'));
    const opened: string[] = [];
    server.use(
      http.get(API_ROUTE.replyStream, ({ params }) => void opened.push(String(params.streamId))),
      stream.handler,
    );
    serveSession(STREAM_ID, asked, answered, askedThere);

    tell();

    expect(await screen.findByText('Written')).toBeInTheDocument();
    expect(screen.getByText('asked in the other tab')).toBeInTheDocument();
    expect(screen.getByText('an answer')).toBeInTheDocument();

    const reply = aMessage(STREAM_ID, 'assistant', 'Written live');
    serveSession(null, asked, answered, askedThere, reply);
    stream.finish(sseFrame('token', { token: ' live' }, '1-2'), sseFrame('end', {}, '1-3'));
    tell();

    expect(await screen.findByText('Written live')).toBeInTheDocument();
    await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));
    expect(screen.getAllByText('asked in the other tab')).toHaveLength(1);
    expect(opened).toEqual([STREAM_ID]);
  });

  it('shows as saved when it ended before this tab could join', async () => {
    const { tell } = await openSession();
    serveSession(null, asked, answered, askedThere, aMessage('m4', 'assistant', 'already done'));

    tell();

    expect(await screen.findByText('already done')).toBeInTheDocument();
    expect(screen.getByText('asked in the other tab')).toBeInTheDocument();
  });

  it('changes nothing here when it belongs to another Session', async () => {
    const { tell } = await openSession();
    let lists = 0;
    server.use(
      getListSessionsMockHandler(() => {
        lists += 1;
        return { sessions: [], nextCursor: null, hasMore: false };
      }),
    );
    // Served, but never asked for: this Session is not the one that changed.
    serveSession(STREAM_ID, asked, answered, askedThere);

    tell(OTHER_ID);

    await waitFor(() => expect(lists).toBeGreaterThan(0));
    expect(screen.queryByText('asked in the other tab')).not.toBeInTheDocument();
    expect(useChatStreamStore.getState().reply).toEqual(IDLE_REPLY);
  });

  it('is not joined by the tab that sent it, which hears of it too', async () => {
    const { tell } = await openSession();
    const stream = mockOpenReplyStream(sseFrame('token', { token: 'Mine' }, '1-1'));
    let opened = 0;
    server.use(
      http.get(API_ROUTE.replyStream, () => void (opened += 1)),
      stream.handler,
      getSendMessageMockHandler({ messageId: 'm3', streamId: STREAM_ID }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: resources.chat.composer.label }),
      'asked here{Enter}',
    );
    await screen.findByText('Mine');
    serveSession(STREAM_ID, asked, answered, aMessage('m3', 'user', 'asked here'));

    tell();
    // The Session still names the stream for a moment after it ended here.
    stream.finish(sseFrame('end', {}, '1-2'));
    await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));
    tell();
    await delay(50);

    expect(opened).toBe(1);
    expect(screen.getAllByText('asked here')).toHaveLength(1);
    expect(screen.getByText('Mine')).toBeInTheDocument();
  });
});
