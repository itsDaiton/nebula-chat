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
});
