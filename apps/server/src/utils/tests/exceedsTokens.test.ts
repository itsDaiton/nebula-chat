import { get_encoding } from 'tiktoken';
import { describe, expect, it, vi } from 'vitest';
import { exceedsTokens } from '@server/utils/exceedsTokens';

vi.mock('tiktoken', { spy: true });

describe('exceedsTokens', () => {
  it('needs no tokenizer for text with no more bytes than the limit', () => {
    expect(exceedsTokens('a'.repeat(2_000), 2_000)).toBe(false);
    expect(get_encoding).not.toHaveBeenCalled();
  });

  it.each([
    ['prose', ' hello', 1],
    ['a script written without spaces', '你', 1],
    ['one unbroken run', 'a'.repeat(8), 1],
    ['a run of spaces', ' '.repeat(128), 1],
  ])('allows exactly the limit and refuses one more token of %s', (_, unit, tokens) => {
    expect(exceedsTokens(unit.repeat(2_000 / tokens), 2_000)).toBe(false);
    expect(exceedsTokens(unit.repeat(2_000 / tokens + 1), 2_000)).toBe(true);
  });

  it('counts the text of a special token as plain text', () => {
    // "<|endoftext|>" is 7 cl100k_base tokens.
    expect(exceedsTokens('<|endoftext|>', 7)).toBe(false);
    expect(exceedsTokens('<|endoftext|>', 6)).toBe(true);
  });

  it('refuses a very long unbroken run without tokenizing all of it', () => {
    const start = performance.now();

    expect(exceedsTokens('a'.repeat(128_000), 2_000)).toBe(true);
    // Milliseconds in slices, over ten seconds as one piece.
    expect(performance.now() - start).toBeLessThan(2_000);
  });
});
