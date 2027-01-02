const SNIPPET_CONTEXT = 40;

// Whitespace is collapsed so a multi-line Message reads as one line in the palette.
export const snippetAround = (content: string, query: string) => {
  const text = content.replace(/\s+/g, ' ').trim();
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (start === -1) return undefined;
  const from = Math.max(0, start - SNIPPET_CONTEXT);
  const to = Math.min(text.length, start + query.length + SNIPPET_CONTEXT);
  return `${from > 0 ? '…' : ''}${text.slice(from, to)}${to < text.length ? '…' : ''}`;
};
