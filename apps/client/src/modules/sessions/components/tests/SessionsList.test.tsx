import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getArchiveSessionMockHandler,
  getListSessionsMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { resources } from '@/resources';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { API_ROUTE } from '@/test/api';
import { aSession, mockGetSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const layout = vi.hoisted(() => ({ isDesktop: true }));
vi.mock('@/shared/hooks/useIsDesktop', () => ({ useIsDesktop: () => layout.isDesktop }));

const { sessions: copy, sidebar } = resources;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const aListed = (id: string, title: string, createdAt = '2026-06-15T11:00:00.000Z') => ({
  id,
  title,
  createdAt,
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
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

  it('loads the list again from its retry button', async () => {
    let isDown = true;
    server.use(
      http.get(API_ROUTE.sessions, () =>
        isDown
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json({
              sessions: [aListed('s1', 'Index strategy')],
              nextCursor: null,
              hasMore: false,
            }),
      ),
    );
    await renderRoute('/');
    await screen.findByText(copy.loadFailed);

    isDown = false;
    await userEvent.click(screen.getByRole('button', { name: resources.common.retry }));

    expect(await screen.findByText('Index strategy')).toBeInTheDocument();
    expect(screen.queryByText(copy.loadFailed)).not.toBeInTheDocument();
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

describe('SessionsList groups', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', VisibleObserver);
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });

  const group = (name: string) => within(screen.getByRole('list', { name }));

  it('puts Sessions under Today, This week and Earlier, and the next page into the same groups', async () => {
    server.use(
      getListSessionsMockHandler(({ request }) =>
        new URL(request.url).searchParams.get('cursor')
          ? {
              sessions: [aListed('s3', 'Also this week', daysAgo(4)), aListed('s4', 'Long ago')],
              nextCursor: null,
              hasMore: false,
            }
          : {
              sessions: [
                aListed('s1', 'Just now', daysAgo(0)),
                aListed('s2', 'This week', daysAgo(3)),
              ],
              nextCursor: 'next',
              hasMore: true,
            },
      ),
    );

    await renderRoute('/');

    expect(await screen.findByText('Long ago')).toBeInTheDocument();
    expect(group(sidebar.groups.today).getAllByRole('link')).toHaveLength(1);
    expect(group(sidebar.groups.thisWeek).getAllByRole('link')).toHaveLength(2);
    expect(group(sidebar.groups.earlier).getByRole('link', { name: 'Long ago' })).toBeVisible();
  });

  it('drops a group with its last Session', async () => {
    let listed = [aListed('s1', 'Just now', daysAgo(0)), aListed('s2', 'Long ago')];
    server.use(
      getListSessionsMockHandler(() => ({ sessions: listed, nextCursor: null, hasMore: false })),
      getArchiveSessionMockHandler(() => {
        listed = listed.slice(1);
        return { ...aListed('s1', 'Just now'), archived: true };
      }),
    );
    await renderRoute('/');
    await screen.findByRole('heading', { name: sidebar.groups.today });

    await userEvent.click(screen.getByRole('button', { name: `${copy.archive} Just now` }));

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: sidebar.groups.today })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { name: sidebar.groups.earlier })).toBeInTheDocument();
  });

  it('asks once for a next page that fails, not again and again', async () => {
    const asked = vi.fn();
    server.use(
      http.get(API_ROUTE.sessions, ({ request }) => {
        if (new URL(request.url).searchParams.get('cursor')) {
          asked();
          return HttpResponse.json({ message: 'down' }, { status: 400 });
        }
        return HttpResponse.json({
          sessions: [aListed('s1', 'First page')],
          nextCursor: 'next',
          hasMore: true,
        });
      }),
    );
    await renderRoute('/');
    await screen.findByRole('alert');
    const askedOnce = asked.mock.calls.length;

    await new Promise((resolve) => {
      setTimeout(resolve, 200);
    });

    expect(asked).toHaveBeenCalledTimes(askedOnce);
  });
});
