import { afterEach, describe, expect, it, vi } from 'vitest';
import { allowedLangs } from '@/modules/chat/utils/markdown/allowedLangs';
import { highlightCode } from '@/modules/chat/utils/markdown/highlightCode';

const KEYWORD = 'var(--shiki-token-keyword)';

const spyOnDownloads = () =>
  allowedLangs.map((language) => ({ name: language.names[0], load: vi.spyOn(language, 'load') }));

const downloaded = (spies: ReturnType<typeof spyOnDownloads>) =>
  spies.filter(({ load }) => load.mock.calls.length > 0).map(({ name }) => name);

describe('highlightCode', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock('shiki/core');
    vi.resetModules();
  });

  it('colours tokens with the theme variables, so one render serves light and dark', async () => {
    const html = await highlightCode('const x = 1;', 'typescript');

    expect(html).toContain(KEYWORD);
    expect(html).not.toMatch(/color:#[0-9a-f]{3,6}/i);
  });

  it('shows a language outside the allow-list as plain text', async () => {
    const html = await highlightCode('some <code>', 'brainfuck');

    expect(html).toContain('some &#x3C;code>');
  });

  it('downloads only the language the block names', async () => {
    const spies = spyOnDownloads();

    await highlightCode('x = 1', 'python');

    expect(downloaded(spies)).toEqual(['python']);
  });

  it.each([
    ['rs', 'let x = 1;'],
    ['xml', '<a b="c"/>'],
  ])('highlights %s, an alias or a language another one embeds', async (language, code) => {
    expect(await highlightCode(code, language)).toContain('var(--shiki-token-');
  });

  it('colours the code inside a Markdown fence', async () => {
    const html = await highlightCode('# Title\n\n```go\nfunc main() {}\n```', 'markdown');

    expect(html).toContain(`<span style="color:${KEYWORD}">func</span>`);
  });

  it('loads a language again after its download failed', async () => {
    const sql = spyOnDownloads().find(({ name }) => name === 'sql');
    sql?.load.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(highlightCode('SELECT 1', 'sql')).rejects.toThrow('Failed to fetch');
    expect(await highlightCode('SELECT 1', 'sql')).toContain(KEYWORD);
  });

  it('loads the highlighter again after its download failed', async () => {
    const core = await import('shiki/core');
    const createHighlighterCore = vi
      .fn(core.createHighlighterCore)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    vi.resetModules();
    vi.doMock('shiki/core', () => ({ ...core, createHighlighterCore }));
    const fresh = await import('@/modules/chat/utils/markdown/highlightCode');

    await expect(fresh.highlightCode('SELECT 1', 'sql')).rejects.toThrow('Failed to fetch');
    expect(await fresh.highlightCode('SELECT 1', 'sql')).toContain(KEYWORD);
  });
});
