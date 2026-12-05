import { AIMessage, HumanMessage } from '@langchain/core/messages';
import { describe, expect, it } from 'vitest';
import { countTokens } from '@worker/llm/countTokens';
import { packHistory } from '@worker/llm/packHistory';

const human = (text: string) => new HumanMessage(text);

describe('packHistory', () => {
  it('returns every message when the whole history fits the budget', () => {
    const history = [human('one'), human('two'), human('three')];

    expect(packHistory(history, { maxInputTokens: 1000 })).toHaveLength(3);
  });

  it('returns an empty array when the fixed cost alone exhausts the budget', () => {
    const systemPrompt = 'a fairly long system prompt that eats the whole budget by itself';
    const history = [human('hello')];

    expect(
      packHistory(history, { maxInputTokens: countTokens(systemPrompt), systemPrompt }),
    ).toEqual([]);
  });

  it('reserves budget for the system prompt and the new user message', () => {
    const systemPrompt = 'system';
    const userMessage = 'user';
    const history = [human('some earlier turn')];

    const fixed = countTokens(systemPrompt) + countTokens(userMessage);
    const historyCost = countTokens('some earlier turn');

    // One token short of fitting the history alongside the fixed cost.
    const packed = packHistory(history, {
      maxInputTokens: fixed + historyCost - 1,
      systemPrompt,
      userMessage,
    });

    expect(packed).toEqual([]);
  });

  it('keeps the most recent messages and drops the oldest', () => {
    const history = [human('oldest'), human('middle'), human('newest')];
    const budget = countTokens('middle') + countTokens('newest');

    const packed = packHistory(history, { maxInputTokens: budget });

    expect(packed.map((m) => m.text)).toEqual(['middle', 'newest']);
  });

  it('preserves chronological order in the returned suffix', () => {
    const history = [human('first'), new AIMessage('second'), human('third')];

    const packed = packHistory(history, { maxInputTokens: 1000 });

    expect(packed.map((m) => m.text)).toEqual(['first', 'second', 'third']);
  });

  it('stops at the first message too large to fit rather than skipping it', () => {
    const history = [human('tiny'), human('an extremely long message '.repeat(50)), human('end')];
    const budget = countTokens('tiny') + countTokens('end') + 5;

    const packed = packHistory(history, { maxInputTokens: budget });

    // The oversized middle message halts the walk, so 'tiny' is never reached.
    expect(packed.map((m) => m.text)).toEqual(['end']);
  });

  it('returns an empty array for an empty history', () => {
    expect(packHistory([], { maxInputTokens: 1000 })).toEqual([]);
  });

  it('returns an empty array when maxInputTokens is zero or negative', () => {
    expect(packHistory([human('hi')], { maxInputTokens: 0 })).toEqual([]);
    expect(packHistory([human('hi')], { maxInputTokens: -10 })).toEqual([]);
  });
});
