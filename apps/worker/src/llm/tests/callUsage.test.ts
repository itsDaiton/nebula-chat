import { describe, expect, it } from 'vitest';
import { countTokens } from '@worker/llm/countTokens';
import { billedTokens, estimateUsage, reportedUsage, sumUsage } from '@worker/llm/callUsage';

const REPORTED = {
  input_tokens: 100,
  output_tokens: 20,
  total_tokens: 120,
  input_token_details: { cache_read: 40 },
};

describe('reportedUsage', () => {
  it('splits the cached input tokens from the rest', () => {
    expect(reportedUsage(REPORTED)).toEqual({
      inputTokens: 60,
      cachedInputTokens: 40,
      outputTokens: 20,
      estimated: false,
    });
  });

  it('is nothing when the provider reported nothing', () => {
    expect(reportedUsage(undefined)).toBeUndefined();
  });
});

describe('estimateUsage', () => {
  const parts = { model: 'gpt-4o-mini', input: ['system', 'human'], output: ['an', 'swer'] };

  it('prefers what the provider reported', () => {
    expect(estimateUsage(REPORTED, parts)?.estimated).toBe(false);
  });

  it('counts the parts itself, flagged as an estimate, when none was reported', () => {
    expect(estimateUsage(undefined, parts)).toEqual({
      inputTokens: countTokens('system', parts.model) + countTokens('human', parts.model),
      cachedInputTokens: 0,
      outputTokens: countTokens('an', parts.model) + countTokens('swer', parts.model),
      estimated: true,
    });
  });

  it('is nothing when nothing was produced, so a call that never streamed is not billed', () => {
    expect(estimateUsage(undefined, { ...parts, output: [] })).toBeUndefined();
  });
});

describe('sumUsage and billedTokens', () => {
  const a = { inputTokens: 1, cachedInputTokens: 2, outputTokens: 3, estimated: false };
  const b = { inputTokens: 10, cachedInputTokens: 20, outputTokens: 30, estimated: true };

  it('adds two calls and keeps the estimate flag', () => {
    expect(sumUsage(a, b)).toEqual({
      inputTokens: 11,
      cachedInputTokens: 22,
      outputTokens: 33,
      estimated: true,
    });
    expect(sumUsage(undefined, b)).toBe(b);
  });

  it('counts every token a call used, and nothing for no call', () => {
    expect(billedTokens(a)).toBe(6);
    expect(billedTokens(undefined)).toBeNull();
  });
});
