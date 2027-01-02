import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { getRestoreSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { holdSession } from '@/test/auth';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { TICK_MARGIN_MS } from '@/test/time';

const { archived } = resources.settings;

const aSession = (id: string, title: string, isArchived: boolean, messageCount = 3) => ({
  id,
  title,
  createdAt: '2026-06-15T11:00:00.000Z',
  archived: isArchived,
  archivedAt: isArchived
    ? new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 - TICK_MARGIN_MS).toISOString()
    : null,
  messageCount,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
});

/** Serves the active list and the archived one, the way the server filters on `archived=true`. */
const serveLists = (
  active: ReturnType<typeof aSession>[],
  archivedOnes: ReturnType<typeof aSession>[],
) => {
  const state = { active, archived: archivedOnes };
  server.use(
    http.get(API_ROUTE.sessions, ({ request }) => {
      const wantsArchived = new URL(request.url).searchParams.get('archived') === 'true';
      return HttpResponse.json({
        sessions: wantsArchived ? state.archived : state.active,
        nextCursor: null,
        hasMore: false,
      });
    }),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );
  return state;
};

beforeEach(() => {
  useSettingsDialogStore.setState({ isOpen: true, section: 'archived' });
});

describe('ArchivedSessionsSetting', () => {
  it('lists the archived Sessions with Open and Restore', async () => {
    await holdSession({ isAnonymous: false });
    serveLists([], [aSession('s1', 'Old pricing notes', true)]);

    await renderRoute('/');

    expect(await screen.findByText('Old pricing notes')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: `${archived.open} Old pricing notes` }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: `${archived.restore} Old pricing notes` }),
    ).toBeInTheDocument();
  });

  it('shows when each Session was archived and how many messages it holds', async () => {
    await holdSession({ isAnonymous: false });
    serveLists(
      [],
      [aSession('s1', 'Old pricing notes', true, 12), aSession('s2', 'One-liner', true, 1)],
    );

    await renderRoute('/');

    expect(await screen.findByText('Archived 3d ago · 12 messages')).toBeInTheDocument();
    expect(screen.getByText('Archived 3d ago · 1 message')).toBeInTheDocument();
  });

  it('falls back to the creation time when the timestamp is missing', async () => {
    await holdSession({ isAnonymous: false });
    serveLists([], [{ ...aSession('s1', 'Old pricing notes', true, 2), archivedAt: null }]);

    await renderRoute('/');

    expect(
      await screen.findByText(/^Archived \d+(d|w|mo|y) ago · 2 messages$/),
    ).toBeInTheDocument();
  });

  it('says so when nothing is archived', async () => {
    await holdSession({ isAnonymous: false });
    serveLists([], []);

    await renderRoute('/');

    expect(await screen.findByText(archived.empty)).toBeInTheDocument();
  });

  it('restores a Session back into the left panel list', async () => {
    await holdSession({ isAnonymous: false });
    const state = serveLists([], [aSession('s1', 'Old pricing notes', true)]);
    let restored = '';
    server.use(
      getRestoreSessionMockHandler(({ params }) => {
        restored = String(params.sessionId);
        state.archived = [];
        state.active = [aSession('s1', 'Old pricing notes', false)];
        return aSession('s1', 'Old pricing notes', false);
      }),
    );
    await renderRoute('/');

    await userEvent.click(
      await screen.findByRole('button', { name: `${archived.restore} Old pricing notes` }),
    );

    await waitFor(() => expect(restored).toBe('s1'));
    expect(await screen.findByText(archived.empty)).toBeInTheDocument();
  });

  it('opens the Session read-only in the chat and closes the dialog', async () => {
    await holdSession({ isAnonymous: false });
    serveLists([], [aSession('s1', 'Old pricing notes', true)]);

    const { router } = await renderRoute('/');
    await userEvent.click(
      await screen.findByRole('button', { name: `${archived.open} Old pricing notes` }),
    );

    await waitFor(() => expect(router.state.location.pathname).toBe('/s/s1'));
    expect(useSettingsDialogStore.getState().isOpen).toBe(false);
  });

  it('spins only the Restore being clicked and disables the others', async () => {
    await holdSession({ isAnonymous: false });
    serveLists(
      [],
      [aSession('s1', 'Old pricing notes', true), aSession('s2', 'Weekly plan', true)],
    );
    server.use(getRestoreSessionMockHandler(() => new Promise<never>(() => undefined)));
    await renderRoute('/');

    await userEvent.click(
      await screen.findByRole('button', { name: `${archived.restore} Old pricing notes` }),
    );

    const clicked = screen.getByRole('button', { name: `${archived.restore} Old pricing notes` });
    const sibling = screen.getByRole('button', { name: `${archived.restore} Weekly plan` });
    await waitFor(() => expect(clicked).toHaveAttribute('aria-busy', 'true'));
    expect(sibling).toBeDisabled();
    expect(sibling).not.toHaveAttribute('aria-busy');
  });
});

describe('ArchivedSessionsSetting data states', () => {
  const hold = () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    return { held, release };
  };

  it('shows a named skeleton while the list loads, then the Sessions', async () => {
    await holdSession({ isAnonymous: false });
    const { held, release } = hold();
    server.use(
      http.get(API_ROUTE.sessions, async ({ request }) => {
        if (new URL(request.url).searchParams.get('archived') === 'true') await held;
        return HttpResponse.json({ sessions: [], nextCursor: null, hasMore: false });
      }),
      getGetMessageAllowanceMockHandler({ metered: false }),
    );

    await renderRoute('/');

    expect(await screen.findByRole('status', { name: archived.loading })).toBeInTheDocument();
    expect(screen.queryByText(archived.empty)).not.toBeInTheDocument();
    release();
    expect(await screen.findByText(archived.empty)).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: archived.loading })).not.toBeInTheDocument();
  });

  it('marks Show more busy while the next page loads', async () => {
    await holdSession({ isAnonymous: false });
    const { held, release } = hold();
    server.use(
      http.get(API_ROUTE.sessions, async ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('archived') !== 'true') {
          return HttpResponse.json({ sessions: [], nextCursor: null, hasMore: false });
        }
        if (params.get('cursor')) {
          await held;
          return HttpResponse.json({
            sessions: [aSession('s2', 'Second page', true)],
            nextCursor: null,
            hasMore: false,
          });
        }
        return HttpResponse.json({
          sessions: [aSession('s1', 'First page', true)],
          nextCursor: 'next',
          hasMore: true,
        });
      }),
      getGetMessageAllowanceMockHandler({ metered: false }),
    );

    await renderRoute('/');
    await userEvent.click(await screen.findByRole('button', { name: archived.loadMore }));

    expect(await screen.findByRole('button', { name: archived.loadMore })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    release();
    expect(await screen.findByText('Second page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: archived.loadMore })).not.toBeInTheDocument();
  });

  it('says so when the archived Sessions cannot be loaded', async () => {
    await holdSession({ isAnonymous: false });
    server.use(
      http.get(API_ROUTE.sessions, ({ request }) =>
        new URL(request.url).searchParams.get('archived') === 'true'
          ? HttpResponse.json({ message: 'boom' }, { status: 500 })
          : HttpResponse.json({ sessions: [], nextCursor: null, hasMore: false }),
      ),
      getGetMessageAllowanceMockHandler({ metered: false }),
    );

    await renderRoute('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(archived.error);
    expect(screen.queryByRole('status', { name: archived.loading })).not.toBeInTheDocument();
  });
});
