import type { BaseMessage } from '@langchain/core/messages';
import { countTokens } from '@worker/llm/countTokens';

export type WindowLimits = {
  maxInputTokens: number;
  model?: string;
  systemPrompt?: string;
  userMessage?: string;
};

// Returns the longest suffix of history that fits within maxInputTokens
// after reserving space for the system prompt and the new user message.
export const packHistory = (history: BaseMessage[], limits: WindowLimits): BaseMessage[] => {
  const { maxInputTokens, model, systemPrompt = '', userMessage = '' } = limits;

  const fixedTokens =
    (systemPrompt ? countTokens(systemPrompt, model) : 0) +
    (userMessage ? countTokens(userMessage, model) : 0);

  let budget = maxInputTokens - fixedTokens;
  if (budget <= 0) return [];

  const result: BaseMessage[] = [];

  // Walk backwards — most recent messages have priority
  for (const message of history.toReversed()) {
    const msgTokens = countTokens(message.text, model);
    if (msgTokens > budget) break;
    result.unshift(message);
    budget -= msgTokens;
  }

  return result;
};
