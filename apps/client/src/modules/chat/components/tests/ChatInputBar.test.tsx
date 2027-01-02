import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getGetMessageAllowanceMockHandler,
  getGetSpendAllowanceMockHandler,
} from '@/libs/api/generated/chat/chat.msw';
import type { OwnKey } from '@/libs/api/generated/model/ownKey';
import type { SessionDetail } from '@/libs/api/generated/model/sessionDetail';
import { getListOwnKeysMockHandler } from '@/libs/api/generated/own-keys/own-keys.msw';
import { getGetSessionMockHandler } from '@/libs/api/generated/sessions/sessions.msw';
import { ChatInputBar } from '@/modules/chat/components/ChatInputBar';
import { useChatStream } from '@/modules/chat/hooks/useChatStream';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useLearnedBlocksStore } from '@/modules/chat/stores/useLearnedBlocksStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { isReplyInFlight } from '@/modules/chat/streaming/replyState';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { aSession, mockGetSession, refreshSession } from '@/test/auth';
import { aCappedSpendAllowance, aMeteredAllowance } from '@/test/allowance';
import { mockReplyStream, sseFrame } from '@/test/chat';
import { server } from '@/test/msw';
import { createTestQueryClient } from '@/test/render';
import { renderInRouter } from '@/test/renderRoute';

const SESSION_ID = '11111111-1111-4111-8111-111111111111';

// The send accepted: the Message is persisted and its reply is on this stream.
const accepted = () =>
  HttpResponse.json(
    {
      messageId: '22222222-2222-4222-8222-222222222222',
      streamId: '33333333-3333-4333-8333-333333333333',
    },
    { status: 202 },
  );

beforeEach(() => {
  vi.clearAllMocks();
  useMessageStore.setState({ message: '' });
  useModelStore.setState({ selectedModel: 'gpt-4o-mini', parameters: {} });
  useLearnedBlocksStore.setState({ learned: {} });
  // An open Session, so a send goes straight to it.
  useChatStreamStore.setState({
    history: [],
    allowanceReached: null,
    sessionId: SESSION_ID,
  });
  server.use(
    mockGetSession(aSession()),
    getGetMessageAllowanceMockHandler(aMeteredAllowance(5)),
    mockReplyStream(sseFrame('end', {})),
  );
});

// As ChatContainer wires it: the send carries the composer's picked Model.
const ConnectedChatInputBar = () => {
  const { send } = useChatStream();
  const { selectedModel: model, parameters } = useModel();
  return (
    <ChatInputBar
      onSend={(content) => void send(content, { model, parameters, mode: 'direct' })}
      isLoading={false}
    />
  );
};

describe('ChatInputBar on a Retired model', () => {
  it('asks for another Model in place of sending, then sends on the one chosen', async () => {
    let sent: unknown;
    server.use(
      http.post(API_ROUTE.sendMessage, async ({ request }) => {
        sent = await request.json();
        return accepted();
      }),
    );
    useModelStore.setState({ selectedModel: 'gpt-4-turbo' });
    await renderInRouter(<ConnectedChatInputBar />);

    expect(await screen.findByRole('note')).toHaveTextContent(resources.chat.retiredModel.notice);
    expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: resources.chat.retiredModel.chooseModel }),
    );
    await userEvent.click(await screen.findByRole('option', { name: /GPT-4o mini/ }));

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox'), 'hello');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() =>
      expect(sent).toEqual({ content: 'hello', model: 'gpt-4o-mini', parameters: {} }),
    );
  });

  it('shows the same guidance when a stale tab sends on a Model retired since, keeping the draft', async () => {
    server.use(
      http.post(API_ROUTE.sendMessage, () =>
        HttpResponse.json(
          {
            success: false,
            error: 'ModelRetired',
            message: 'The Model gpt-4o is retired. Choose another Model to continue.',
          },
          { status: 410 },
        ),
      ),
    );
    useModelStore.setState({ selectedModel: 'gpt-4o' });
    await renderInRouter(<ConnectedChatInputBar />);

    await userEvent.type(screen.getByRole('textbox'), 'hello');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('note')).toHaveTextContent(resources.chat.retiredModel.notice);
    expect(screen.getByRole('textbox')).toHaveValue('hello');
    expect(
      screen.getByRole('button', { name: resources.chat.retiredModel.chooseModel }),
    ).toBeInTheDocument();
  });
});

describe('ChatInputBar on a Premium model', () => {
  it('asks a Guest to sign up in place of sending', async () => {
    useModelStore.setState({ selectedModel: 'claude-fable-5-2' });
    await renderInRouter(<ConnectedChatInputBar />);

    expect(await screen.findByRole('note')).toHaveTextContent(
      resources.chat.modelPicker.signUpToUse,
    );
    expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument();
  });

  it('shows the same guidance when a stale tab is refused, keeping the draft', async () => {
    server.use(
      mockGetSession(aSession({ isAnonymous: false, emailVerified: false })),
      http.post(API_ROUTE.sendMessage, () =>
        HttpResponse.json(
          {
            success: false,
            error: 'ModelNotAllowed',
            message: 'The Model gpt-4o is not available to your account.',
          },
          { status: 403 },
        ),
      ),
    );
    useModelStore.setState({ selectedModel: 'gpt-4o' });
    await renderInRouter(<ConnectedChatInputBar />);
    refreshSession();

    await userEvent.type(screen.getByRole('textbox'), 'hello');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByRole('note')).toHaveTextContent(
      resources.chat.modelPicker.verifyToUse,
    );
    expect(screen.getByRole('textbox')).toHaveValue('hello');
  });
});

describe('ChatInputBar', () => {
  it('asks a Guest at the message allowance to register, then sends once verified', async () => {
    let isRegistered = false;
    let sends = 0;
    server.use(
      // Only a verified Registered user is uncapped (ADR-0021).
      mockGetSession(() => aSession({ isAnonymous: !isRegistered, emailVerified: isRegistered })),
      http.post(API_ROUTE.sendMessage, () => {
        sends += 1;
        return isRegistered
          ? accepted()
          : HttpResponse.json(
              {
                success: false,
                error: 'MessageAllowanceReached',
                message: 'Message allowance exceeded: a Guest can send at most 10 messages.',
              },
              { status: 403 },
            );
      }),
    );
    await renderInRouter(<ConnectedChatInputBar />);
    refreshSession();

    await userEvent.type(screen.getByRole('textbox'), 'hello');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    const prompt = await screen.findByRole('alert');
    expect(prompt).toHaveTextContent(resources.chat.messageAllowance.title);
    expect(
      screen.getByRole('link', { name: resources.chat.messageAllowance.action }),
    ).toHaveAttribute('href', '/auth');
    expect(screen.getByRole('textbox')).toHaveValue('hello');

    isRegistered = true;
    refreshSession();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => expect(sends).toBe(2));
    await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));
    expect(useChatStreamStore.getState().allowanceReached).toBeNull();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('counts a Guest down as messages are sent, then the wall takes the composer’s place at zero', async () => {
    let remaining = 2;
    server.use(
      getGetMessageAllowanceMockHandler(() => aMeteredAllowance(remaining)),
      http.post(API_ROUTE.sendMessage, () => {
        remaining -= 1;
        return accepted();
      }),
    );
    await renderInRouter(<ConnectedChatInputBar />);
    refreshSession();

    expect(await screen.findByRole('status')).toHaveTextContent('2 of 10 messages left');

    await userEvent.type(screen.getByRole('textbox'), 'first');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('1 of 10 message left'),
    );
    await waitFor(() => expect(isReplyInFlight(useChatStreamStore.getState().reply)).toBe(false));

    await userEvent.type(screen.getByRole('textbox'), 'second');
    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    const wall = await screen.findByRole('alert');
    expect(wall).toHaveTextContent(resources.chat.messageAllowance.title);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps the composer, and its Stop, until the reply that spent the allowance ends', async () => {
    server.use(getGetMessageAllowanceMockHandler(aMeteredAllowance(0)));
    await renderInRouter(<ChatInputBar onSend={vi.fn()} isLoading />);
    refreshSession();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      resources.chat.messageAllowance.title,
    );
    expect(screen.getByRole('button', { name: resources.chat.stopReply })).toBeInTheDocument();
  });
});

describe('ChatInputBar at a spent Spend allowance', () => {
  const serveSpent = (keys: OwnKey[], waitingRun: SessionDetail['waitingRun'] = null) =>
    server.use(
      mockGetSession(aSession({ isAnonymous: false, emailVerified: true })),
      getGetSpendAllowanceMockHandler(aCappedSpendAllowance(0)),
      getListOwnKeysMockHandler({ enabled: true, keys }),
      getGetSessionMockHandler({
        id: SESSION_ID,
        title: 'Chat',
        createdAt: '2026-06-15T11:00:00.000Z',
        archived: false,
        archivedAt: null,
        messageCount: 2,
        replyMode: 'run',
        mock: false,
        parameters: {},
        activeStreamId: null,
        activeRunId: null,
        waitingRun,
      }),
    );
  const aKey = (status: OwnKey['status']): OwnKey => ({
    provider: 'openai',
    lastFour: 'abcd',
    status,
    updatedAt: '2026-06-15T11:00:00.000Z',
  });

  const renderBar = async () => {
    const queryClient = createTestQueryClient();
    await renderInRouter(<ConnectedChatInputBar />, { queryClient });
    refreshSession();
    return { queryClient };
  };

  it.each([
    ['no key of their own', []],
    ['a key that failed its check', [aKey('invalid')]],
  ])('puts the wall in place of the composer for a user with %s', async (_case, keys) => {
    serveSpent(keys);
    await renderBar();

    expect(await screen.findByRole('alert')).toHaveTextContent(resources.chat.spendAllowance.title);
    await waitFor(() => expect(screen.queryByRole('textbox')).not.toBeInTheDocument());
  });

  it('keeps the composer for a user with a valid key, whose replies the server still takes', async () => {
    serveSpent([aKey('valid')]);
    const { queryClient } = await renderBar();

    await screen.findByRole('alert');
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('keeps the composer after a refused send when the read says money is left, so another can clear it', async () => {
    serveSpent([]);
    server.use(getGetSpendAllowanceMockHandler(aCappedSpendAllowance(1)));
    useChatStreamStore.setState({ allowanceReached: 'spend' });
    const { queryClient } = await renderBar();

    await screen.findByRole('alert');
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('leaves focus in Settings when a key added there brings the composer back', async () => {
    useSettingsDialogStore.setState({ isOpen: true });
    serveSpent([aKey('valid')]);
    await renderBar();

    expect(await screen.findByRole('textbox')).not.toHaveFocus();
    useSettingsDialogStore.setState({ isOpen: false });
  });

  it('keeps the composer while a Run waits for its answer', async () => {
    serveSpent([], { id: 'run-1', streamId: null, stepsCompleted: 2 });
    const { queryClient } = await renderBar();

    await screen.findByText(resources.chat.clarify.answerHint);
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });
});
