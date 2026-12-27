import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Parameters } from '@/libs/api/generated/model/parameters';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { getGetRunMockHandler } from '@/libs/api/generated/runs/runs.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import {
  getGetSessionMockHandler,
  getListSessionsMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { useRunModeStore } from '@/modules/chat/stores/useRunModeStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { resources } from '@/resources';
import { DASH } from '@/shared/utils/format/dash';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aSession, holdSession, mockGetSession } from '@/test/auth';
import { API_ROUTE, mockApiError } from '@/test/api';
import { effortCatalog } from '@/test/models';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { aRun, RUN_ID } from '@/test/runs';
import { TICK_MARGIN_MS } from '@/test/time';
import { stubViewport } from '@/test/viewport';

const layout = vi.hoisted(() => ({ isDesktop: true }));
vi.mock('@/shared/hooks/useIsDesktop', () => ({ useIsDesktop: () => layout.isDesktop }));

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const MODEL_ID = 'gpt-4.1-mini';
const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000 - TICK_MARGIN_MS).toISOString();
const message = (id: string, createdAt: string) => ({
  id,
  sessionId: SESSION_ID,
  content: 'hi',
  role: 'user',
  tokenCount: null,
  cached: false,
  createdAt,
  model: null,
  estimatedCostUsd: null,
  runId: null,
  contextTokens: null,
  contextMessages: null,
  unansweredRunId: null,
});

const inspector = () => screen.findByRole('complementary', { name: resources.shell.inspector });
const serveSession = (replyMode: 'run' | 'direct', parameters: Parameters = {}) =>
  server.use(
    getGetSessionMockHandler({
      id: SESSION_ID,
      title: 'Run events in the SSE parser',
      createdAt: '2026-10-27T18:02:00.000Z',
      archived: false,
      archivedAt: null,
      messageCount: 0,
      replyMode,
      parameters,
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
  );

beforeEach(() => {
  localStorage.clear();
  layout.isDesktop = true;
  stubViewport(true);
  usePanelStore.setState({ leftOpen: true, rightOpen: true, sheetOpen: false });
  useInspectorStore.setState({ selectedRunId: null });
  useRunModeStore.setState({ isRunMode: false });
  useChatStreamStore.setState({ history: [], sessionId: undefined, reply: IDLE_REPLY });
  useModelStore.setState({ selectedModel: MODEL_ID, parameters: {} });
  server.use(
    mockGetSession(aSession()),
    getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
    getGetMessageAllowanceMockHandler({ metered: false }),
    getGetSessionMockHandler({
      id: SESSION_ID,
      title: 'Run events in the SSE parser',
      createdAt: '2026-10-27T18:02:00.000Z',
      archived: false,
      archivedAt: null,
      messageCount: 0,
      replyMode: 'direct' as const,
      parameters: {},
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
    getListMessagesMockHandler([message('m1', minutesAgo(30)), message('m2', minutesAgo(2))]),
  );
});

/** Opens the Inspector beside a new chat, where it starts closed. */
const openOnNewChat = async () => {
  await renderRoute('/');
  await userEvent.click(
    await screen.findByRole('button', { name: resources.shell.togglePanel.right }),
  );
};

describe('Inspector Session view', () => {
  it("shows the open Session's Model, limits, Message count and dates", async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());

    expect(await panel.findByText('GPT-4.1 mini')).toBeInTheDocument();
    expect(panel.getByText(MODEL_ID)).toBeInTheDocument();
    expect(panel.getByText('1,047,576 tokens')).toBeInTheDocument();
    expect(panel.getByText('32,768 tokens')).toBeInTheDocument();
    expect(await panel.findByText('2')).toBeInTheDocument();
    expect(panel.getByText('2m')).toBeInTheDocument();
    expect(panel.getByText(/^27 Oct, \d\d:\d\d$/)).toBeInTheDocument();
    expect(panel.queryByText(/system prompt/i)).not.toBeInTheDocument();
  });

  describe('Parameters', () => {
    /** The value beside "Reasoning effort", on the effort a Model takes. */
    const effortShown = async () => {
      const label = await within(await inspector()).findByText(resources.parameters.effort);
      return label.nextElementSibling;
    };

    beforeEach(() => {
      server.use(
        getGetModelCatalogMockHandler(effortCatalog),
        getListMessagesMockHandler([{ ...message('m1', minutesAgo(2)), model: 'gpt-6-luna' }]),
      );
    });

    it("lists the Session's own, not a draft that has not been sent", async () => {
      serveSession('direct', { effort: 'low' });
      await renderRoute(`/s/${SESSION_ID}`);
      expect(await effortShown()).toHaveTextContent('Low');

      act(() => useModelStore.getState().setParameters({ effort: 'none' }));

      expect(await effortShown()).toHaveTextContent('Low');
    });

    it("names the Model's default while the Session sets none", async () => {
      await renderRoute(`/s/${SESSION_ID}`);

      expect(await effortShown()).toHaveTextContent('Medium (default)');
    });

    it("follows the composer's on a new chat", async () => {
      useModelStore.setState({ selectedModel: 'gpt-6-luna', parameters: { effort: 'low' } });
      await openOnNewChat();

      expect(await effortShown()).toHaveTextContent('Low');
    });

    it('says nothing of effort for a Model that takes none', async () => {
      server.use(
        getListMessagesMockHandler([
          { ...message('m1', minutesAgo(2)), model: 'claude-haiku-4-5' },
        ]),
      );
      await renderRoute(`/s/${SESSION_ID}`);
      const panel = within(await inspector());

      expect(await panel.findByText('Claude Haiku 4.5')).toBeInTheDocument();
      expect(panel.queryByText(resources.parameters.effort)).not.toBeInTheDocument();
    });
  });

  it('holds a named loading region until the Session is read', async () => {
    const { promise: held, resolve: release } = Promise.withResolvers<void>();
    server.use(
      http.get(API_ROUTE.session, async () => {
        await held;
      }),
    );
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());
    const region = { name: resources.inspector.loading };

    expect(await panel.findByRole('status', region)).toBeInTheDocument();
    release();

    expect(await panel.findByText('GPT-4.1 mini')).toBeInTheDocument();
    expect(panel.queryByRole('status', region)).not.toBeInTheDocument();
  });

  it.each(['direct', 'run'] as const)(
    'counts no Messages in a %s Session whose Messages could not be read',
    async (replyMode) => {
      serveSession(replyMode);
      server.use(mockApiError('get', API_ROUTE.messages, 404));

      await renderRoute(`/s/${SESSION_ID}`);

      const row = await within(await inspector()).findByText(resources.inspector.session.messages);
      expect(row.nextElementSibling).toHaveTextContent(DASH);
    },
  );

  it('shows the Model of the latest reply that has one, not the composer pick', async () => {
    server.use(
      getListMessagesMockHandler([
        { ...message('m1', minutesAgo(30)), role: 'assistant', model: 'gpt-4o' },
        { ...message('m2', minutesAgo(10)), role: 'assistant', model: 'gpt-4.1' },
        { ...message('m3', minutesAgo(2)), role: 'assistant', runId: 'run-1' },
      ]),
    );
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());

    expect(await panel.findByText('GPT-4.1')).toBeInTheDocument();
    expect(panel.queryByText('GPT-4.1 mini')).not.toBeInTheDocument();
  });

  it("keeps the composer's pick for a Session whose Messages record no Model", async () => {
    server.use(
      getListMessagesMockHandler([{ ...message('m1', minutesAgo(2)), role: 'assistant' }]),
    );
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());

    expect(await panel.findByText('GPT-4.1 mini')).toBeInTheDocument();
  });

  it('shows the Model a new chat will use when no Session is open', async () => {
    await openOnNewChat();
    const panel = within(await inspector());

    expect(await panel.findByText('GPT-4.1 mini')).toBeInTheDocument();
    expect(panel.getByText(resources.inspector.session.newChatNotice)).toBeInTheDocument();
    expect(panel.queryByText(resources.inspector.session.messages)).not.toBeInTheDocument();
  });
});

describe('Inspector view by Reply mode', () => {
  it('has no tab strip', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    await inspector();

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows the Run view in a Run Session, on the newest Run, under a Session header', async () => {
    serveSession('run');
    server.use(
      getListMessagesMockHandler([
        message('m1', minutesAgo(30)),
        { ...message('m2', minutesAgo(2)), role: 'assistant', runId: RUN_ID },
      ]),
      getGetRunMockHandler(aRun()),
    );
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());

    expect(await panel.findByRole('region', { name: 'Turn 2' })).toBeInTheDocument();
    expect(panel.getByText(resources.inspector.session.created)).toBeInTheDocument();
    expect(await panel.findByText('2')).toBeInTheDocument();
    expect(panel.queryByText(resources.inspector.session.model)).not.toBeInTheDocument();
  });

  it('keeps a Run selected after leaving the Session and coming back', async () => {
    serveSession('run');
    server.use(
      getListMessagesMockHandler([
        { ...message('m2', minutesAgo(2)), role: 'assistant', runId: RUN_ID },
      ]),
      getGetRunMockHandler(aRun()),
    );
    const { router } = await renderRoute(`/s/${SESSION_ID}`);
    expect(await within(await inspector()).findByRole('region', { name: 'Turn 2' })).toBeVisible();

    await act(() => router.navigate({ to: '/' }));
    await act(() => router.navigate({ to: '/s/$id', params: { id: SESSION_ID } }));

    const panel = within(await inspector());
    expect(await panel.findByRole('region', { name: 'Turn 2' })).toBeInTheDocument();
    expect(panel.queryByText(resources.inspector.run.emptyTitle)).not.toBeInTheDocument();
  });

  it('shows the Session view in a Direct reply Session', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    const panel = within(await inspector());

    expect(await panel.findByText(resources.inspector.session.model)).toBeInTheDocument();
    expect(panel.queryByText(resources.inspector.run.emptyTitle)).not.toBeInTheDocument();
  });

  it('on a new chat follows the Run toggle', async () => {
    await holdSession({ isAnonymous: false });
    await openOnNewChat();
    const panel = within(await inspector());
    expect(await panel.findByText(resources.inspector.session.model)).toBeInTheDocument();

    act(() => useRunModeStore.setState({ isRunMode: true }));

    expect(await panel.findByText(resources.inspector.run.emptyTitle)).toBeInTheDocument();
    expect(panel.queryByText(resources.inspector.session.model)).not.toBeInTheDocument();
  });

  it('opens when another component selects a Run', async () => {
    serveSession('run');
    usePanelStore.setState({ rightOpen: false });
    server.use(getGetRunMockHandler(aRun()));
    await renderRoute(`/s/${SESSION_ID}`);
    // A Run is picked from the thread, which shows once the Session is open.
    await screen.findAllByText('hi');
    expect(screen.queryByRole('complementary', { name: resources.shell.inspector })).toBeNull();

    act(() => useInspectorStore.getState().selectRun(RUN_ID));

    expect(
      await within(await inspector()).findByRole('region', { name: 'Turn 2' }),
    ).toBeInTheDocument();
  });

  it('closes from its own button', async () => {
    await openOnNewChat();
    await inspector();

    await userEvent.click(screen.getByRole('button', { name: resources.inspector.close }));

    await waitFor(() =>
      expect(
        screen.queryByRole('complementary', { name: resources.shell.inspector }),
      ).not.toBeInTheDocument(),
    );
  });
});

describe('Inspector on a small screen', () => {
  it('shows the same view in the bottom sheet', async () => {
    layout.isDesktop = false;
    await renderRoute(`/s/${SESSION_ID}`);

    await userEvent.click(screen.getByRole('button', { name: resources.shell.togglePanel.right }));
    const sheet = within(await screen.findByRole('dialog', { name: resources.shell.inspector }));

    expect(await sheet.findByText('GPT-4.1 mini')).toBeInTheDocument();
    await userEvent.click(sheet.getByRole('button', { name: resources.inspector.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
