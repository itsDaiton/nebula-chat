import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatInput } from '@/modules/chat/components/ChatInput';
import { useChatStreamStore } from '@/modules/chat/stores/useChatStreamStore';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import { IDLE_REPLY } from '@/modules/chat/streaming/replyState';
import { renderInRouter } from '@/test/renderRoute';

const baseProps = {
  onSend: vi.fn(),
  isLoading: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  useMessageStore.setState({ message: '' });
  useChatStreamStore.setState({ reply: IDLE_REPLY });
});

describe('ChatInput', () => {
  it('writes typed text into the message store', async () => {
    await renderInRouter(<ChatInput {...baseProps} />);

    await userEvent.type(screen.getByRole('textbox'), 'hi');

    expect(useMessageStore.getState().message).toBe('hi');
  });

  it('sends the message on submit and clears the box', async () => {
    const onSend = vi.fn();
    await renderInRouter(<ChatInput {...baseProps} onSend={onSend} />);
    await userEvent.type(screen.getByRole('textbox'), 'hello');

    await userEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(onSend).toHaveBeenCalledWith('hello');
    expect(useMessageStore.getState().message).toBe('');
  });

  it.each(['', '   '])(
    'holds the send button for "%s", until there is something to send',
    async (blank) => {
      useMessageStore.setState({ message: blank });
      await renderInRouter(<ChatInput {...baseProps} />);
      expect(screen.getByRole('button', { name: /send message/i })).toBeDisabled();

      await userEvent.type(screen.getByRole('textbox'), 'hello');

      expect(screen.getByRole('button', { name: /send message/i })).toBeEnabled();
    },
  );

  it.each([
    ['a blank message', '   ', false],
    ['a message while a reply streams', 'hello', true],
  ])('sends nothing on Enter for %s', async (_case, message, isLoading) => {
    useMessageStore.setState({ message });
    await renderInRouter(<ChatInput {...baseProps} isLoading={isLoading} />);

    await userEvent.type(screen.getByRole('textbox'), '{Enter}');

    expect(baseProps.onSend).not.toHaveBeenCalled();
  });

  it('offers to stop the reply while it streams, in place of sending', async () => {
    useMessageStore.setState({ message: 'hello' });
    useChatStreamStore.setState({ reply: { status: 'sending', stopRequested: false } });
    await renderInRouter(<ChatInput {...baseProps} isLoading />);

    await userEvent.click(screen.getByRole('button', { name: /stop reply/i }));

    expect(useChatStreamStore.getState().reply).toEqual({ status: 'sending', stopRequested: true });
    expect(baseProps.onSend).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument();
  });

  it('offers no stop button when no reply is streaming', async () => {
    await renderInRouter(<ChatInput {...baseProps} />);

    expect(screen.queryByRole('button', { name: /stop reply/i })).not.toBeInTheDocument();
  });
});
