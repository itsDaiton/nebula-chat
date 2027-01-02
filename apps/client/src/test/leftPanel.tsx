import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import {
  getGetSessionMockHandler,
  getListSessionsMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import { getGetMessageAllowanceMockHandler } from '@/libs/api/generated/chat/chat.msw';
import { resources } from '@/resources';
import { useSearchStore } from '@/shared/stores/useSearchStore';
import { usePanelStore } from '@/shared/stores/usePanelStore';
import { aSession, mockGetSession, refreshSession } from '@/test/auth';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';
import { afterEach, beforeEach, vi } from 'vitest';
import { stubViewport } from '@/test/viewport';

const NOW = new Date('2026-06-15T12:00:00.000Z');
const HOUR = 3_600_000;
export const FIRST = '11111111-1111-4111-8111-111111111111';
export const SECOND = '22222222-2222-4222-8222-222222222222';

const aListedSession = (id: string, title: string, msAgo: number) => ({
  id,
  title,
  createdAt: new Date(NOW.getTime() - msAgo).toISOString(),
  archived: false,
  archivedAt: null,
  messageCount: 0,
  replyMode: 'direct' as const,
  mock: false,
  parameters: {},
});

export const sessions = [
  aListedSession(FIRST, 'Run events in the SSE parser', 2 * 60_000),
  aListedSession(SECOND, 'BullMQ vs Redis Streams', 3 * HOUR),
] satisfies [unknown, unknown];

let listed: (typeof sessions)[number][] = sessions;

const serveSessions = () =>
  server.use(
    getListSessionsMockHandler(() => ({ sessions: listed, nextCursor: null, hasMore: false })),
    getGetSessionMockHandler({
      id: FIRST,
      title: sessions[0].title,
      createdAt: sessions[0].createdAt,
      archived: false,
      archivedAt: null,
      messageCount: 0,
      replyMode: 'direct' as const,
      mock: false,
      parameters: {},
      activeStreamId: null,
      activeRunId: null,
      waitingRun: null,
    }),
    getListMessagesMockHandler([]),
    getGetMessageAllowanceMockHandler({ metered: false }),
  );

/** Answers the archive route and removes the Session from the list the server then serves. */
export const serveArchive = (onRequest: (id: string) => void = () => {}) =>
  server.use(
    http.post('*/api/sessions/:sessionId/archive', ({ params }) => {
      const id = String(params.sessionId);
      onRequest(id);
      listed = listed.filter((session) => session.id !== id);
      return HttpResponse.json({
        ...sessions.find((session) => session.id === id),
        archived: true,
        archivedAt: '2026-06-16T11:00:00.000Z',
        messageCount: 0,
        replyMode: 'direct' as const,
        mock: false,
        parameters: {},
      });
    }),
  );

/** Answers the restore route and puts the Session back in the list the server then serves. */
export const serveRestore = (onRequest: (id: string) => void = () => {}) =>
  server.use(
    http.post('*/api/sessions/:sessionId/restore', ({ params }) => {
      const id = String(params.sessionId);
      onRequest(id);
      listed = sessions;
      return HttpResponse.json({
        ...sessions.find((session) => session.id === id),
        archived: false,
      });
    }),
  );

/** Through the real session guard, so each test's user replaces the one better-auth's store still holds. */
export const renderPanel = async (path = '/', user = aSession({ isAnonymous: false })) => {
  server.use(mockGetSession(user));
  const view = await renderRoute(path, { seedSession: false });
  await waitFor(() =>
    expect(screen.queryByRole('status', { name: resources.auth.loading })).not.toBeInTheDocument(),
  );
  refreshSession();
  return view;
};

export const panel = () => within(document.querySelector('aside') as HTMLElement);

/** Fake time, a desktop viewport, an open left panel and the two listed Sessions served: what every left-panel test starts from. */
export const setUpLeftPanelTests = () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
    localStorage.clear();
    stubViewport(true);
    usePanelStore.setState({ leftOpen: true, rightOpen: false, sheetOpen: false });
    listed = sessions;
    toast.dismiss();
    useSearchStore.setState({ isOpen: false });
    serveSessions();
  });

  afterEach(() => {
    vi.useRealTimers();
  });
};
