import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetSessionMockHandler,
  getListSessionsMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { resources } from '@/resources';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { useDrawerStore } from '@/shared/stores/useDrawerStore';
import { useSearchStore } from '@/shared/stores/useSearchStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aSession, mockGetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { stubViewport } from '@/test/viewport';

const toggleThemeMode = vi.hoisted(() => vi.fn());
vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'dark', toggleThemeMode }),
}));

const layout = vi.hoisted(() => ({ isDesktop: true }));
vi.mock('@/shared/hooks/useIsDesktop', () => ({ useIsDesktop: () => layout.isDesktop }));

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const session = {
  id: SESSION_ID,
  title: 'Run events in the SSE parser',
  createdAt: '2026-06-15T11:00:00.000Z',
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
};

const setDesktop = (isDesktop: boolean) => {
  layout.isDesktop = isDesktop;
};

const sessionsPanel = () => screen.queryByText(resources.sessions.empty);
const inspector = () => screen.queryByRole('complementary', { name: resources.shell.inspector });
const toggleRight = () => screen.getByRole('button', { name: resources.shell.togglePanel.right });
const toggleLeft = () => screen.getByRole('button', { name: resources.shell.togglePanel.left });

beforeEach(() => {
  toggleThemeMode.mockClear();
  localStorage.clear();
  setDesktop(true);
  stubViewport(true);
  usePanelStore.setState({
    leftOpen: true,
    rightOpen: true,
    sheetOpen: false,
    newChatPanelOpen: false,
  });
  useDrawerStore.setState({ isOpen: false });
  useSearchStore.setState({ isOpen: false });
  useChatStreamStore.setState({ sessionId: undefined, reply: IDLE_REPLY });
  server.use(
    mockGetSession(aSession()),
    getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
    getGetSessionMockHandler({
      ...session,
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
    getListMessagesMockHandler([]),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );
});

describe('AppShell on desktop', () => {
  it('frames the page with the header, both panels and the open Session title', async () => {
    await renderRoute(`/s/${SESSION_ID}`);

    expect(await screen.findByRole('heading', { name: session.title })).toBeInTheDocument();
    expect(screen.getByText(resources.chat.appName)).toBeInTheDocument();
    expect(await screen.findByText(resources.sessions.empty)).toBeInTheDocument();
    expect(
      screen.getByRole('complementary', { name: resources.shell.inspector }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('collapses and expands the left panel from the header', async () => {
    await renderRoute('/');
    await screen.findByText(resources.sessions.empty);

    await userEvent.click(toggleLeft());
    expect(sessionsPanel()).not.toBeInTheDocument();

    await userEvent.click(toggleLeft());
    expect(await screen.findByText(resources.sessions.empty)).toBeInTheDocument();
  });

  it('collapses the Inspector from the header and with its shortcut', async () => {
    await renderRoute(`/s/${SESSION_ID}`);

    await userEvent.click(screen.getByRole('button', { name: resources.shell.togglePanel.right }));
    expect(inspector()).not.toBeInTheDocument();

    await userEvent.keyboard('{Control>}i{/Control}');
    expect(inspector()).toBeInTheDocument();
  });

  it('toggles the colour mode with its shortcut, bound once', async () => {
    await renderRoute('/');

    await userEvent.keyboard('{Control>}{Shift>}y{/Shift}{/Control}');

    expect(toggleThemeMode).toHaveBeenCalledTimes(1);
  });

  it('keeps a collapsed panel collapsed after a reload', async () => {
    const first = await renderRoute('/');
    await userEvent.click(toggleLeft());
    first.unmount();

    // A reload forgets memory but not localStorage.
    const saved = localStorage.getItem('nebula-panels') ?? '';
    usePanelStore.setState({ leftOpen: true });
    localStorage.setItem('nebula-panels', saved);
    await usePanelStore.persist.rehydrate();
    await renderRoute('/');

    await waitFor(() => expect(toggleLeft()).toHaveAttribute('aria-pressed', 'false'));
    expect(sessionsPanel()).not.toBeInTheDocument();
  });
});

describe('AppShell with the left panel closed', () => {
  const header = () => within(screen.getByRole('main'));

  it('hands the focus over between the two left toggles', async () => {
    await renderRoute('/');
    await screen.findByText(resources.sessions.empty);

    await userEvent.click(toggleLeft());
    expect(toggleLeft()).toHaveFocus();

    await userEvent.click(toggleLeft());
    expect(toggleLeft()).toHaveFocus();
  });

  it('offers a new chat in the header', async () => {
    usePanelStore.setState({ leftOpen: false });
    const { router } = await renderRoute(`/s/${SESSION_ID}`);

    await userEvent.click(header().getByRole('button', { name: resources.sidebar.newChat }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('offers search in the header', async () => {
    usePanelStore.setState({ leftOpen: false });
    await renderRoute('/');

    await userEvent.click(header().getByRole('button', { name: resources.shell.search }));

    expect(await screen.findByPlaceholderText(resources.commandPalette.placeholder)).toBeVisible();
  });
});

describe('the Inspector on a new chat', () => {
  it('starts closed and leaves what a Session remembers alone', async () => {
    const { router } = await renderRoute('/');
    await screen.findByText(resources.sessions.empty);
    expect(inspector()).not.toBeInTheDocument();

    await userEvent.click(toggleRight());
    expect(inspector()).toBeInTheDocument();
    await userEvent.click(toggleRight());
    expect(inspector()).not.toBeInTheDocument();

    await router.navigate({ to: '/s/$id', params: { id: SESSION_ID } });
    await waitFor(() => expect(inspector()).toBeInTheDocument());
  });

  it('starts closed again after it was opened on the chat before', async () => {
    const { router } = await renderRoute('/');
    await screen.findByText(resources.sessions.empty);
    await userEvent.click(toggleRight());

    await router.navigate({ to: '/s/$id', params: { id: SESSION_ID } });
    await screen.findByRole('heading', { name: session.title });
    await router.navigate({ to: '/' });

    await waitFor(() => expect(inspector()).not.toBeInTheDocument());
  });
});

describe('the Inspector while a new chat gets its first reply', () => {
  it('toggles what a Session remembers, before the route does', async () => {
    await renderRoute('/');
    await screen.findByText(resources.sessions.empty);

    act(() =>
      useChatStreamStore.setState({ sessionId: SESSION_ID, reply: { status: 'streaming' } }),
    );
    expect(inspector()).toBeInTheDocument();
    await userEvent.click(toggleRight());

    expect(inspector()).not.toBeInTheDocument();
    expect(usePanelStore.getState().rightOpen).toBe(false);
  });
});

describe('the floating right panel of a narrow desktop window', () => {
  beforeEach(() => stubViewport(false));

  it('stays closed until it is asked for, so it never covers the page it floats over', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByRole('heading', { name: session.title });
    expect(inspector()).not.toBeInTheDocument();

    await userEvent.click(toggleRight());
    expect(inspector()).toBeInTheDocument();
  });

  it('closes with Escape and gives the focus back to its toggle', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByRole('heading', { name: session.title });
    await userEvent.click(toggleRight());
    expect(inspector()).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(inspector()).not.toBeInTheDocument();
    expect(toggleRight()).toHaveFocus();
  });

  it('closes with its close button and gives the focus back to its toggle', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByRole('heading', { name: session.title });
    await userEvent.click(toggleRight());

    await userEvent.click(screen.getByRole('button', { name: resources.inspector.close }));

    expect(inspector()).not.toBeInTheDocument();
    expect(toggleRight()).toHaveFocus();
  });

  it('leaves an Escape to the title being renamed and to an open dialog', async () => {
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByRole('heading', { name: session.title });
    await userEvent.click(toggleRight());

    await userEvent.click(await screen.findByRole('button', { name: session.title }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: resources.sessions.rename.label })).toBeNull();
    expect(inspector()).toBeInTheDocument();

    await userEvent.keyboard('{Control>}k{/Control}');
    await screen.findByPlaceholderText(resources.commandPalette.placeholder);
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByPlaceholderText(resources.commandPalette.placeholder)).toBeNull(),
    );
    expect(inspector()).toBeInTheDocument();
  });

  it('keeps a docked panel open on Escape in a wide window', async () => {
    stubViewport(true);
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByRole('heading', { name: session.title });

    await userEvent.keyboard('{Escape}');

    expect(inspector()).toBeInTheDocument();
  });
});

describe('AppShell on a small screen', () => {
  beforeEach(() => setDesktop(false));

  it('opens the left panel as a drawer from the menu button and closes it with Escape', async () => {
    await renderRoute('/');

    await userEvent.click(screen.getByRole('button', { name: resources.shell.menu }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByText(resources.sessions.empty)).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens the Inspector as a bottom sheet and closes it with Escape', async () => {
    await renderRoute('/');

    await userEvent.click(screen.getByRole('button', { name: resources.shell.togglePanel.right }));
    const sheet = await screen.findByRole('dialog', { name: resources.shell.inspector });
    expect(sheet).toHaveAttribute('data-side', 'bottom');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes the Inspector sheet on navigation', async () => {
    const { router } = await renderRoute('/');
    await userEvent.click(screen.getByRole('button', { name: resources.shell.togglePanel.right }));
    await screen.findByRole('dialog');

    await router.navigate({ to: '/s/$id', params: { id: SESSION_ID } });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes the drawer on navigation', async () => {
    const { router } = await renderRoute('/');
    await userEvent.click(screen.getByRole('button', { name: resources.shell.menu }));
    await screen.findByRole('dialog');

    await router.navigate({ to: '/s/$id', params: { id: SESSION_ID } });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
