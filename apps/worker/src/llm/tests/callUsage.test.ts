import { describe, expect, it } from 'vitest';
import {
  billedTokens,
  estimateUsage,
  reportedUsage,
  sumUsage,
  usageOf,
} from '@worker/llm/callUsage';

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
      reasoningTokens: 0,
      estimated: false,
    });
  });

  it('counts the reasoning tokens apart, still part of the output', () => {
    expect(reportedUsage({ ...REPORTED, output_token_details: { reasoning: 15 } })).toMatchObject({
      outputTokens: 20,
      reasoningTokens: 15,
    });
  });

  it('is nothing when the provider reported nothing', () => {
    expect(reportedUsage(undefined)).toBeUndefined();
  });
});

describe('usageOf', () => {
  it('finds the thinking tokens Anthropic reports only in its raw usage', () => {
    const message = {
      usage_metadata: REPORTED,
      response_metadata: { usage: { output_tokens_details: { thinking_tokens: 7 } } },
    };

    expect(reportedUsage(usageOf(message))).toMatchObject({ outputTokens: 20, reasoningTokens: 7 });
  });

  it('leaves usage as it is when the raw one says nothing of thinking', () => {
    const message = {
      usage_metadata: REPORTED,
      response_metadata: { usage: { output_tokens_details: null } },
    };

    expect(usageOf(message)).toEqual(REPORTED);
  });
});

describe('estimateUsage', () => {
  const parts = { model: 'gpt-4o-mini', input: ['system', 'human'], output: ['an', 'swer'] };

  it('prefers what the provider reported', () => {
    expect(estimateUsage(REPORTED, parts)?.estimated).toBe(false);
  });

  it('counts the parts itself, flagged as an estimate, when none was reported', () => {
    expect(estimateUsage(undefined, parts)).toEqual({
      inputTokens: 2,
      cachedInputTokens: 0,
      outputTokens: 2,
      reasoningTokens: 0,
      estimated: true,
    });
  });

  it('is nothing when nothing was produced, so a call that never streamed is not billed', () => {
    expect(estimateUsage(undefined, { ...parts, output: [] })).toBeUndefined();
  });
});

describe('sumUsage and billedTokens', () => {
  const a = {
    inputTokens: 1,
    cachedInputTokens: 2,
    outputTokens: 3,
    reasoningTokens: 1,
    estimated: false,
  };
  const b = {
    inputTokens: 10,
    cachedInputTokens: 20,
    outputTokens: 30,
    reasoningTokens: 4,
    estimated: true,
  };

  it('adds two calls and keeps the estimate flag', () => {
    expect(sumUsage(a, b)).toEqual({
      inputTokens: 11,
      cachedInputTokens: 22,
      outputTokens: 33,
      reasoningTokens: 5,
      estimated: true,
    });
    expect(sumUsage(undefined, b)).toBe(b);
  });

  it('counts every token a call used, and nothing for no call', () => {
    expect(billedTokens(a)).toBe(6);
    expect(billedTokens(undefined)).toBeNull();
  });
});
