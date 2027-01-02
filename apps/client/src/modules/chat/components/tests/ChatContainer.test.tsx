import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetMessageAllowanceMockHandler,
  getSendMessageMockHandler,
} from '@/libs/api/generated/chat/chat.msw';
import { getListMessagesMockHandler } from '@/libs/api/generated/messages/messages.msw';
import {
  getGetSessionMockHandler,
  getListSessionsMockHandler,
} from '@/libs/api/generated/sessions/sessions.msw';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { resources } from '@/resources';
import { API_ROUTE, mockApiError } from '@/test/api';
import { holdSession } from '@/test/auth';
import { mockReplyStream, sseFrame } from '@/test/chat';
import { server } from '@/test/msw';
import { renderRoute } from '@/test/renderRoute';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';
const STREAM_ID = '33333333-3333-4333-8333-333333333333';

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

describe('ChatContainer regenerate', () => {
  beforeEach(() => {
    useChatStreamStore.setState({
      history: [],
      reply: IDLE_REPLY,
      sessionId: undefined,
      streamId: null,
      cancelledRunId: null,
    });
  });

  it.each(['run', 'direct'] as const)(
    'in a %s Session replaces the last reply, showing its prompt once',
    async (replyMode) => {
      await holdSession({ isAnonymous: false, emailVerified: true });
      const sent: unknown[] = [];
      server.use(
        getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
        getGetMessageAllowanceMockHandler({ metered: false }),
        getGetSessionMockHandler({
          id: SESSION_ID,
          title: 'Chat',
          createdAt: '2026-06-15T11:00:00.000Z',
          archived: false,
          archivedAt: null,
          messageCount: 2,
          replyMode,
          mock: false,
          parameters: {},
          activeStreamId: null,
          activeRunId: null,
          waitingRun: null,
        }),
        // The server deletes the old reply on the send and saves the new one under its stream's id.
        getListMessagesMockHandler(() => [
          aMessage('m1', 'user', 'keep BullMQ?'),
          sent.length === 0
            ? aMessage('m2', 'assistant', 'Keep BullMQ.')
            : aMessage(STREAM_ID, 'assistant', 'Again.'),
        ]),
        getSendMessageMockHandler(async ({ request }) => {
          sent.push(await request.json());
          return { messageId: 'm1', streamId: STREAM_ID };
        }),
        mockReplyStream(sseFrame('token', { token: 'Again.' }), sseFrame('end', {})),
        http.get(API_ROUTE.run, () => new HttpResponse(null, { status: 404 })),
      );
      await renderRoute(`/s/${SESSION_ID}`);

      await userEvent.click(
        await screen.findByRole('button', { name: resources.chat.meta.regenerate }),
      );

      await waitFor(() =>
        expect(sent).toMatchObject([{ content: 'keep BullMQ?', regenerateMessageId: 'm1' }]),
      );
      expect(await screen.findByText('Again.')).toBeInTheDocument();
      expect(screen.getAllByText('keep BullMQ?')).toHaveLength(1);
      expect(screen.queryByText('Keep BullMQ.')).not.toBeInTheDocument();
    },
  );
});

describe('ChatContainer when a Session fails to load', () => {
  it('explains the failure and refetches it on "Try again", busy while it does', async () => {
    await holdSession({ isAnonymous: false, emailVerified: true });
    server.use(
      getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
      getGetMessageAllowanceMockHandler({ metered: false }),
      mockApiError('get', API_ROUTE.session, 500, {
        success: false,
        error: 'InternalServerError',
        message: 'The Session could not be read',
      }),
      getListMessagesMockHandler([aMessage('m1', 'user', 'keep BullMQ?')]),
    );
    await renderRoute(`/s/${SESSION_ID}`);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(resources.sessions.single.error);
    const reason = alert.textContent;

    const { promise: held, resolve: release } = Promise.withResolvers<void>();
    server.use(
      getGetSessionMockHandler(async () => {
        await held;
        return {
          id: SESSION_ID,
          title: 'Chat',
          createdAt: '2026-06-15T11:00:00.000Z',
          archived: false,
          archivedAt: null,
          messageCount: 1,
          replyMode: 'direct' as const,
          mock: false,
          parameters: {},
          activeStreamId: null,
          activeRunId: null,
          waitingRun: null,
        };
      }),
    );
    await userEvent.click(within(alert).getByRole('button', { name: resources.common.retry }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: resources.common.retry })).toHaveAttribute(
        'aria-busy',
        'true',
      ),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(reason);

    release();
    expect(await screen.findByText('keep BullMQ?')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('ChatContainer opening a long Session', () => {
  const thread = Array.from({ length: 70 }, (_, index) =>
    aMessage(`m${index + 1}`, index % 2 ? 'assistant' : 'user', `Message ${index + 1}.`),
  );

  const openLongSession = async () => {
    await holdSession({ isAnonymous: false, emailVerified: true });
    server.use(
      getListSessionsMockHandler({ sessions: [], nextCursor: null, hasMore: false }),
      getGetMessageAllowanceMockHandler({ metered: false }),
      getGetSessionMockHandler({
        id: SESSION_ID,
        title: 'Chat',
        createdAt: '2026-06-15T11:00:00.000Z',
        archived: false,
        archivedAt: null,
        messageCount: thread.length,
        replyMode: 'direct',
        mock: false,
        parameters: {},
        activeStreamId: null,
        activeRunId: null,
        waitingRun: null,
      }),
      getListMessagesMockHandler(thread),
    );
    await renderRoute(`/s/${SESSION_ID}`);
    await screen.findByText('Message 70.');
  };

  beforeEach(() => {
    useChatStreamStore.setState({
      history: [],
      reply: IDLE_REPLY,
      sessionId: undefined,
      streamId: null,
    });
  });

  it('shows the newest Messages first, then every older one above them', async () => {
    await openLongSession();
    expect(screen.queryByText('Message 1.')).not.toBeInTheDocument();

    await screen.findByText('Message 1.');

    expect(screen.getAllByText(/^Message \d+\.$/).map((message) => message.textContent)).toEqual(
      thread.map(({ content }) => content),
    );
  });

  it('jumps to the newest Message on opening and scrolls smoothly to one sent after', async () => {
    server.use(
      getSendMessageMockHandler({
        messageId: '22222222-2222-4222-8222-222222222222',
        streamId: STREAM_ID,
      }),
      mockReplyStream(sseFrame('token', { token: 'Sure.' }), sseFrame('end', {})),
    );
    const scrollIntoView = vi.mocked(window.HTMLElement.prototype.scrollIntoView);

    await openLongSession();
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'instant' });

    await userEvent.type(screen.getByRole('textbox'), 'And now?{Enter}');
    await screen.findByText('Sure.');
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth' });
  });
});
