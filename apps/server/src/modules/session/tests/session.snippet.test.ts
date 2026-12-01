import { describe, expect, it } from 'vitest';
import { snippetAround } from '@server/modules/session/session.snippet';

describe('snippetAround', () => {
  it('collapses whitespace so a multi-line Message reads as one line', () => {
    expect(snippetAround('hello\n\n  world', 'world')).toBe('hello world');
  });

  it('matches without regard to case and keeps the content`s own spelling', () => {
    expect(snippetAround('Say HELLO there', 'hello')).toBe('Say HELLO there');
  });

  it('marks a cut at either end with an ellipsis', () => {
    const text = `${'a'.repeat(60)} needle ${'b'.repeat(60)}`;
    const snippet = snippetAround(text, 'needle')!;

    expect(snippet.startsWith('…')).toBe(true);
    expect(snippet.endsWith('…')).toBe(true);
    expect(snippet).toContain('needle');
  });

  it('answers undefined when the query is not in the content', () => {
    expect(snippetAround('nothing here', 'needle')).toBeUndefined();
  });
});
