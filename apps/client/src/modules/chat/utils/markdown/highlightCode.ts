import type { HighlighterCore } from 'shiki/core';
import { allowedLangs } from '@/modules/chat/utils/markdown/allowedLangs';

const THEME = 'css-variables';

let highlighterPromise: Promise<HighlighterCore> | null = null;

// Shiki loads on first use; its colours are CSS variables, so one theme serves light and dark.
const loadHighlighter = async () => {
  // The engine keeps a failed WASM download for good, so it only gets one that has arrived.
  const [core, { createOnigurumaEngine }, wasm] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/oniguruma'),
    import('shiki/wasm'),
  ]);
  return core.createHighlighterCore({
    langs: [],
    themes: [core.createCssVariablesTheme({ name: THEME, variablePrefix: '--shiki-' })],
    engine: createOnigurumaEngine(wasm),
  });
};

const getHighlighter = () => {
  highlighterPromise ??= loadHighlighter().catch((error: unknown) => {
    // Not kept, so the next block tries again.
    highlighterPromise = null;
    throw error;
  });
  return highlighterPromise;
};

const languagesFor = (code: string, language: string) => {
  const named = allowedLangs.filter(({ names }) => names.includes(language));
  return named.some(({ embeds }) => embeds?.test(code)) ? allowedLangs : named;
};

/** The highlighted HTML for `code`; a language outside the allow-list renders as plain text. */
export const highlightCode = async (code: string, language: string): Promise<string> => {
  const [highlighter, ...grammars] = await Promise.all([
    getHighlighter(),
    ...languagesFor(code, language).map(({ load }) => load()),
  ]);
  await highlighter.loadLanguage(...grammars);
  const lang = grammars.length > 0 ? language : 'text';
  return highlighter.codeToHtml(code, { lang, theme: THEME });
};
