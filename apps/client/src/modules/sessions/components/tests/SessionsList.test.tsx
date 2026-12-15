import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { API_ROUTE } from '@/test/api';
import { aSession, mockGetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const layout = vi.hoisted(() => ({ isMobile: false, showSidePanels: true, showRightPanel: true }));
vi.mock('@/shared/hooks/useResponsiveLayout', () => ({ useResponsiveLayout: () => layout }));

const { sessions: copy } = resources;

const aListed = (id: string, title: string) => ({
  id,
  title,
  createdAt: '2026-06-15T11:00:00.000Z',
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
});

const hold = () => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
};

// A target that is always in view, so the sentinel row asks for the next page at once.
class VisibleObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {}
  observe = () =>
    this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as never);
  disconnect = () => {};
}

beforeEach(() => {
  usePanelStore.setState({ leftOpen: true, rightOpen: false, sheetOpen: false });
  server.use(mockGetSession(aSession()), getGetMessageAllowanceMockHandler({ metered: false }));
});

describe('SessionsList data states', () => {
  it('shows a named skeleton while the first page loads, then the Sessions', async () => {
    const { held, release } = hold();
    server.use(
      http.get(API_ROUTE.sessions, async () => {
        await held;
        return HttpResponse.json({
          sessions: [aListed('s1', 'Index strategy')],
          nextCursor: null,
          hasMore: false,
        });
      }),
    );

    await renderRoute('/');

    expect(await screen.findByRole('status', { name: copy.loading })).toBeInTheDocument();
    release();
    expect(await screen.findByText('Index strategy')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: copy.loading })).not.toBeInTheDocument();
  });

  it('says there are no Sessions yet when the list comes back empty', async () => {
    server.use(
      http.get(API_ROUTE.sessions, () =>
        HttpResponse.json({ sessions: [], nextCursor: null, hasMore: false }),
      ),
    );

    await renderRoute('/');

    expect(await screen.findByText(copy.empty)).toBeInTheDocument();
  });

  it('shows the loadFailed copy, not the raw error message, when the list fails', async () => {
    server.use(
      http.get(API_ROUTE.sessions, () =>
        HttpResponse.json({ message: 'database exploded' }, { status: 500 }),
      ),
    );

    await renderRoute('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(copy.loadFailed);
    expect(screen.queryByText(/database exploded/)).not.toBeInTheDocument();
  });

  it('shows named skeleton rows while the next page loads', async () => {
    vi.stubGlobal('IntersectionObserver', VisibleObserver);
    const { held, release } = hold();
    server.use(
      http.get(API_ROUTE.sessions, async ({ request }) => {
        if (new URL(request.url).searchParams.get('cursor')) {
          await held;
          return HttpResponse.json({
            sessions: [aListed('s2', 'Second page')],
            nextCursor: null,
            hasMore: false,
          });
        }
        return HttpResponse.json({
          sessions: [aListed('s1', 'First page')],
          nextCursor: 'next',
          hasMore: true,
        });
      }),
    );

    await renderRoute('/');

    expect(await screen.findByRole('status', { name: copy.loadingMore })).toBeInTheDocument();
    expect(screen.getByText('First page')).toBeInTheDocument();
    release();
    expect(await screen.findByText('Second page')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: copy.loadingMore })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
