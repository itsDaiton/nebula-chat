import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MarkdownContent } from '@/modules/chat/components/markdown-content';
import { renderWithProviders } from '@/test/render';

vi.mock('@/shared/hooks/useThemeMode', () => ({
  useThemeMode: () => ({ themeMode: 'light', toggleThemeMode: vi.fn() }),
}));

describe('MarkdownContent', () => {
  it('renders plain prose', () => {
    renderWithProviders(<MarkdownContent content="Just some text." />);

    expect(screen.getByText('Just some text.')).toBeInTheDocument();
  });

  it('renders headings as heading elements', () => {
    renderWithProviders(<MarkdownContent content="# Title" />);

    expect(screen.getByRole('heading', { name: 'Title' })).toBeInTheDocument();
  });

  it('renders list items', () => {
    renderWithProviders(<MarkdownContent content={'- one\n- two'} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders a GitHub-flavoured table', () => {
    renderWithProviders(<MarkdownContent content={'| a | b |\n| --- | --- |\n| 1 | 2 |'} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders a fenced code block', () => {
    const { container } = renderWithProviders(
      <MarkdownContent content={'```typescript\nconst x = 1;\n```'} />,
    );

    expect(container.textContent).toContain('const x = 1;');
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

  it('renders • bullets as list items', () => {
    renderWithProviders(<MarkdownContent content={'• one\n• two'} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders inline code', () => {
    const { container } = renderWithProviders(<MarkdownContent content="use `npm install` here" />);

    expect(container.querySelector('code')?.textContent).toBe('npm install');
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

  it('renders an empty string without crashing', () => {
    expect(() => renderWithProviders(<MarkdownContent content="" />)).not.toThrow();
  });
});
