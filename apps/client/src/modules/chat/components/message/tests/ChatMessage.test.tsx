import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChatMessage } from '@/modules/chat/components/message/ChatMessage';
import { highlightCode } from '@/modules/chat/utils/markdown/highlightCode';
import { renderWithProviders } from '@/test/render';

describe('ChatMessage', () => {
  it('renders a User message as its text', () => {
    renderWithProviders(
      <ChatMessage message={{ id: 'm1', role: 'user', content: 'hello there' }} />,
    );

    expect(screen.getByText('hello there')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument();
  });

  it('renders assistant markdown as formatted content', () => {
    renderWithProviders(
      <ChatMessage message={{ id: 'm1', role: 'assistant', content: '# A heading' }} />,
    );

    expect(screen.getByRole('heading', { name: 'A heading' })).toBeInTheDocument();
  });

  it('labels a code block with its language and copies just the code', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ChatMessage
        message={{ id: 'm1', role: 'assistant', content: '```typescript\nconst x = 1;\n```' }}
      />,
    );

    expect(screen.getByText('typescript')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Copy' })[0]!);

    expect(await navigator.clipboard.readText()).toBe('const x = 1;');
  });

  it('highlights a code block through the css-variables theme', async () => {
    // Shiki's first load can outlast the second `findByText` waits on a busy machine.
    await highlightCode('const x = 1;', 'typescript');
    const { container } = renderWithProviders(
      <ChatMessage
        message={{ id: 'm1', role: 'assistant', content: '```typescript\nconst x = 1;\n```' }}
      />,
    );

    await screen.findByText('const', { selector: 'span' });
    expect(container.querySelector('pre')?.innerHTML).toContain('var(--shiki-');
  });

  it('read-only, an answer keeps its text and copy but offers no regenerate', () => {
    renderWithProviders(
      <ChatMessage
        readOnly
        message={{ id: 'm1', role: 'assistant', content: 'an answer' }}
        onRegenerate={() => undefined}
      />,
    );

    expect(screen.getByText('an answer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Regenerate' })).not.toBeInTheDocument();
  });
});
