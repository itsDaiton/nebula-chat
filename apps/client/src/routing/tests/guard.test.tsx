import { renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, delay, http } from 'msw';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSendMessageMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import {
  getCreateSessionMockHandler,
  getGetSessionMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { createQueryClient } from '@/libs/api/queryClient';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { API_ROUTE, mockApiError } from '@/test/api';
import {
  aSession,
  holdSession,
  mockAnonymousSignIn,
  mockGetSession,
  mockSignOut,
  resetSession,
} from '@/test/auth';
import { mockReplyStream, serveChatPage, sseFrame } from '@/test/chat';
import { testCatalog } from '@/test/models';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { stubViewport } from '@/test/viewport';

vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'light', toggleThemeMode: vi.fn() }),
}));

beforeEach(() => {
  serveChatPage();
});

// The guard bootstraps the session itself here, as it does on a page load.
const visit = (path: string) => renderRoute(path, { seedSession: false });

const composer = () => screen.findByRole('textbox', { name: resources.chat.composer.label });

/** Keeps every session read waiting until the returned function lets them answer `session`. */
const holdSessionRead = (session: ReturnType<typeof aSession>) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(API_ROUTE.authSession, async () => {
      await held;
      return HttpResponse.json(session);
    }),
  );
  return () => release();
};

const aNewSession = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'hello',
  createdAt: '2026-10-20T00:00:00.000Z',
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
  activeStreamId: null,
  activeRunId: null,
  waitingRun: null,
};

const aSentMessage = {
  messageId: '22222222-2222-4222-8222-222222222222',
  streamId: '33333333-3333-4333-8333-333333333333',
};

describe('session guard', () => {
  it('mints one Guest when a visitor has no session', async () => {
    let signIns = 0;
    server.use(
      mockGetSession(() => (signIns > 0 ? aSession() : null)),
      mockAnonymousSignIn(() => {
        signIns += 1;
      }),
    );

    await visit('/');

    expect(
      await screen.findByRole('textbox', { name: resources.chat.composer.label }),
    ).toBeInTheDocument();
    expect(signIns).toBe(1);
    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.isGuest).toBe(true));
  });

  it.each([
    ['a Guest', aSession()],
    ['a Registered user', aSession({ isAnonymous: false })],
  ])('renders for %s without minting a second Guest', async (_who, session) => {
    let signIns = 0;
    server.use(
      mockGetSession(session),
      mockAnonymousSignIn(() => {
        signIns += 1;
      }),
    );

    await visit('/');

    expect(
      await screen.findByRole('textbox', { name: resources.chat.composer.label }),
    ).toBeInTheDocument();
    expect(signIns).toBe(0);
  });

  it('guards the auth pages as well', async () => {
    server.use(mockGetSession(null), mockAnonymousSignIn());

    await visit('/auth');

    expect(
      await screen.findByRole('heading', { name: resources.auth.signIn.title }),
    ).toBeInTheDocument();
  });

  it('holds every page but the chat behind a loading state until the session resolves', async () => {
    const release = holdSessionRead(aSession());

    await visit('/auth');

    expect(await screen.findByRole('status', { name: resources.auth.loading })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: resources.auth.signIn.title }),
    ).not.toBeInTheDocument();
    release();
    expect(
      await screen.findByRole('heading', { name: resources.auth.signIn.title }),
    ).toBeInTheDocument();
  });

  it('requests the model catalog once, while the session is still resolving', async () => {
    let sessionAnswered = false;
    const catalogRequests: { beforeSession: boolean }[] = [];
    server.use(
      http.get(API_ROUTE.authSession, async () => {
        await delay(300);
        sessionAnswered = true;
        return HttpResponse.json(aSession());
      }),
      http.get(API_ROUTE.models, () => {
        catalogRequests.push({ beforeSession: !sessionAnswered });
        return HttpResponse.json(testCatalog);
      }),
    );

    await visit('/');

    expect(
      await screen.findByRole('textbox', { name: resources.chat.composer.label }),
    ).toBeInTheDocument();
    await screen.findByRole('button', { name: /GPT-4o mini/ });
    expect(catalogRequests).toEqual([{ beforeSession: true }]);
  });

  it('shows an error instead of a page when no session can be established', async () => {
    server.use(mockGetSession(null), mockApiError('post', API_ROUTE.authSignInAnonymous, 500));

    await visit('/auth');

    expect(await screen.findByRole('alert')).toHaveTextContent(resources.auth.sessionFailed.title);
    expect(
      screen.queryByRole('heading', { name: resources.auth.signIn.title }),
    ).not.toBeInTheDocument();
  });

  it('shows an error when the session cannot be read', async () => {
    server.use(mockApiError('get', API_ROUTE.authSession, 500));

    await visit('/auth');

    expect(await screen.findByRole('alert')).toHaveTextContent(resources.auth.sessionFailed.title);
    // What the chat says is not true here.
    expect(screen.queryByText(resources.auth.chatSessionFailed)).not.toBeInTheDocument();
  });
});

describe('the chat before the session is known', () => {
  beforeEach(() => {
    toast.dismiss();
    resetSession();
    useMessageStore.setState({ message: '' });
    useChatStreamStore.getState().clearSession();
  });

  it.each([
    ['a Guest', aSession(), resources.chat.guestHint, 0],
    ['a Registered user', aSession({ isAnonymous: false }), resources.chat.runHint.off.rest, 4],
  ])('shows nothing meant for either kind of User, then what %s gets', async (...args) => {
    const [, session, hint, starterCount] = args;
    const release = holdSessionRead(session);
    const starters = () =>
      screen
        .queryAllByRole('button')
        .filter(({ textContent }) =>
          resources.chat.starters.some(({ prompt }) => prompt === textContent),
        );

    await visit('/');

    expect(await composer()).toHaveFocus();
    for (const text of [resources.chat.runHint.off.rest, resources.chat.guestHint]) {
      const line = screen.queryByText(text);
      if (line) expect(line).not.toBeVisible();
    }
    expect(screen.queryByText(resources.chat.run.guest)).not.toBeInTheDocument();
    expect(starters()).toHaveLength(0);

    release();
    await waitFor(() => expect(screen.getByText(hint)).toBeVisible());
    expect(starters()).toHaveLength(starterCount);
    expect(await composer()).toHaveFocus();
  });

  it('sends a message written meanwhile once, after the session, and nothing else before it', async () => {
    let sessionAnswered = false;
    const early: string[] = [];
    const sent: string[] = [];
    const record = ({ request }: { request: Request }) => {
      const { pathname } = new URL(request.url);
      if (!sessionAnswered) early.push(pathname);
      if (request.method === 'POST') sent.push(pathname);
    };
    server.events.on('request:start', record);
    const release = holdSessionRead(aSession());
    server.use(
      getCreateSessionMockHandler(aNewSession),
      getGetSessionMockHandler(aNewSession),
      getSendMessageMockHandler(aSentMessage),
      mockReplyStream(sseFrame('token', { token: 'hi there' }), sseFrame('end', {})),
      getListMessagesMockHandler([]),
    );

    const { router } = await visit('/');
    await userEvent.type(await composer(), 'hello{Enter}');
    expect(screen.getByText('hello')).toBeInTheDocument();
    // The catalog's first try is the one request that does not wait.
    expect(early.sort()).toEqual(['/api/auth/get-session', '/api/models']);

    sessionAnswered = true;
    release();
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${aNewSession.id}`));
    expect(sent).toEqual(['/api/sessions', `/api/sessions/${aNewSession.id}/messages`]);
    server.events.removeListener('request:start', record);
  });

  it('keeps trying while an API that is waking up refuses, then loads what failed', async () => {
    let refusals = 0;
    const refuseTwice = () => {
      refusals += 1;
      return refusals <= 2 ? HttpResponse.error() : HttpResponse.json(aSession());
    };
    let catalogTries = 0;
    server.use(
      http.get(API_ROUTE.authSession, refuseTwice),
      http.get(API_ROUTE.models, () => {
        catalogTries += 1;
        return catalogTries === 1 ? HttpResponse.error() : HttpResponse.json(testCatalog);
      }),
    );

    // The app's own client: its queries try once more, which is what brings the catalog back.
    await renderRoute('/', { seedSession: false, queryClient: createQueryClient() });

    expect(await composer()).toBeInTheDocument();
    expect(await screen.findByText(resources.chat.guestHint, {}, { timeout: 3_000 })).toBeVisible();
    expect(
      await screen.findByRole('button', { name: /GPT-4o mini/ }, { timeout: 3_000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText(resources.auth.chatSessionFailed)).not.toBeInTheDocument();
  });

  it('says once why no session can be had, and connects again from there', async () => {
    server.use(mockApiError('get', API_ROUTE.authSession, 500));
    // The app's own client, which toasts each failed query as well.
    await renderRoute('/', { seedSession: false, queryClient: createQueryClient() });

    const message = await screen.findByText(resources.auth.chatSessionFailed);
    await delay(500);
    expect(screen.getAllByText(resources.auth.chatSessionFailed)).toHaveLength(1);

    server.use(mockGetSession(aSession()));
    const toastItem = within(message.closest('li')!);
    await userEvent.click(toastItem.getByRole('button', { name: resources.common.retry }));

    await waitFor(() => expect(screen.getByText(resources.chat.guestHint)).toBeVisible());
  });

  it('says why no session can be had, keeps the draft, and sends it once the API is back', async () => {
    server.use(mockApiError('get', API_ROUTE.authSession, 500));

    const { router } = await visit('/');
    await userEvent.type(await composer(), 'my draft');

    expect((await screen.findAllByText(resources.auth.chatSessionFailed))[0]).toBeInTheDocument();
    expect(screen.queryByText(resources.auth.sessionFailed.title)).not.toBeInTheDocument();
    expect(await composer()).toHaveValue('my draft');

    let sends = 0;
    server.use(
      mockGetSession(aSession()),
      getCreateSessionMockHandler(aNewSession),
      getGetSessionMockHandler(aNewSession),
      getSendMessageMockHandler(() => {
        sends += 1;
        return aSentMessage;
      }),
      mockReplyStream(sseFrame('token', { token: 'hi there' }), sseFrame('end', {})),
      getListMessagesMockHandler([]),
    );
    await userEvent.type(await composer(), '{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe(`/s/${aNewSession.id}`));
    expect(sends).toBe(1);
  });
});

describe('a sign-out', () => {
  beforeEach(async () => {
    stubViewport(true);
    usePanelStore.setState({ leftOpen: true });
    await holdSession({ isAnonymous: false });
  });

  it('holds the app until a Guest exists, and never shows the User who left again', async () => {
    let signedOut = false;
    let mint = () => {};
    const minted = new Promise<void>((resolve) => {
      mint = resolve;
    });
    let isMinted = false;
    const asNobody: string[] = [];
    server.use(
      mockSignOut(() => {
        signedOut = true;
      }),
      http.get(API_ROUTE.authSession, async () => {
        if (!signedOut) return HttpResponse.json(aSession({ isAnonymous: false }));
        if (!isMinted) return HttpResponse.json(null);
        // Slow, so the app is back before the Guest's own read answers.
        await delay(200);
        return HttpResponse.json(aSession());
      }),
      mockAnonymousSignIn(async () => {
        await minted;
        isMinted = true;
      }),
      http.all('*/api/*', ({ request }) => {
        const { pathname } = new URL(request.url);
        if (signedOut && !isMinted && !pathname.startsWith('/api/auth/')) asNobody.push(pathname);
      }),
    );
    await visit('/');
    await userEvent.click(await screen.findByRole('button', { name: resources.userMenu.label }));
    await userEvent.click(
      await screen.findByRole('menuitem', { name: resources.auth.actions.signOut }),
    );

    expect(await screen.findByRole('status', { name: resources.auth.loading })).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: resources.chat.composer.label }),
    ).not.toBeInTheDocument();

    mint();
    expect(await composer()).toBeInTheDocument();
    expect(screen.queryByText(/Ada/)).not.toBeInTheDocument();
    expect(await screen.findByText(resources.account.guest)).toBeInTheDocument();
    expect(asNobody).toEqual([]);
  });
});
