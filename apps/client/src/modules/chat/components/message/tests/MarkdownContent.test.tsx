import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MarkdownContent } from '@/modules/chat/components/message/MarkdownContent';
import { renderWithProviders } from '@/test/render';

vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'light', toggleThemeMode: vi.fn() }),
}));

describe('MarkdownContent', () => {
  it('renders a GitHub-flavoured table', () => {
    renderWithProviders(<MarkdownContent content={'| a | b |\n| --- | --- |\n| 1 | 2 |'} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders a reply wrapped in a markdown fence as Markdown, not one code block', () => {
    renderWithProviders(
      <MarkdownContent content={'```markdown\n# Title\n\n```python\nprint(1)\n```\n```'} />,
    );

    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
  });

  it('labels a fenced block with a language such as c# in full', () => {
    renderWithProviders(<MarkdownContent content={'```c#\nvar x = 1;\n```'} />);

    expect(screen.getByText('c#')).toBeInTheDocument();
  });

  it('keeps a safe link clickable', () => {
    renderWithProviders(<MarkdownContent content="[docs](https://example.com)" />);

    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute(
      'href',
      'https://example.com',
    );
  });

  it('strips the href from a javascript: link, so it cannot execute', () => {
    renderWithProviders(<MarkdownContent content="[click](javascript:alert(1))" />);

    const link = screen.queryByRole('link', { name: 'click' });
    expect(link?.getAttribute('href') ?? '').not.toContain('javascript:');
  });
});
