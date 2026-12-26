import { describe, expect, it } from 'vitest';
import { countTokens } from '@worker/llm/countTokens';

describe('countTokens', () => {
  it('returns 0 for an empty string', () => {
    expect(countTokens('')).toBe(0);
  });

  it('counts a known short phrase against a hand-verified value', () => {
    // " hello world" encodes to 2 cl100k_base tokens; the leading-space form is
    // the canonical single-token spelling of each word.
    expect(countTokens(' hello world')).toBe(2);
  });

  it('grows monotonically with input length', () => {
    const short = countTokens('the quick brown fox');
    const long = countTokens('the quick brown fox jumps over the lazy dog');

    expect(long).toBeGreaterThan(short);
  });

  it('falls back to cl100k_base for an unknown model rather than throwing', () => {
    expect(countTokens('hello', 'not-a-real-model')).toBe(countTokens('hello'));
  });

  it('counts by the tokenizer the catalog names for the Model', () => {
    const text = '日本語のテキスト 你好世界 émoji 😀 naïve café';

    expect(countTokens(text, 'gpt-4o')).toBe(16);
    expect(countTokens(text, 'gpt-4-turbo')).toBe(21);
    expect(countTokens(text, 'claude-3-5-haiku-20241022')).toBe(21);
  });

  it.each(['gpt-4o', 'gpt-4-turbo'])(
    'counts long text the same as the sum of its paragraphs for %s',
    (model) => {
      const paragraph =
        "It's 2026: naïve café, 你好。 日本語のテキスト don't(x[12345]) => 0xdeadbeef99!\n\n";

      expect(countTokens(paragraph.repeat(200), model)).toBe(200 * countTokens(paragraph, model));
    },
  );

  it('counts the text of a special token as plain text', () => {
    expect(countTokens('<|endoftext|>')).toBe(7);
  });

  it('counts a very long unbroken run exactly, in slices', () => {
    const start = performance.now();

    // One token per 64 dashes.
    expect(countTokens('-'.repeat(128_000))).toBe(2_000);
    // Milliseconds in slices, seconds as one piece.
    expect(performance.now() - start).toBeLessThan(2_000);
  });
});
