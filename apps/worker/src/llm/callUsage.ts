import type { UsageMetadata } from '@langchain/core/messages';
import { countTokens } from '@worker/llm/countTokens';

/** What a call used: `inputTokens` are those billed at the full rate, the cached ones are counted apart. */
export type CallUsage = {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  /** Our own count, because the provider reported none. */
  estimated: boolean;
};

// A provider's input total includes the cached tokens.
export const reportedUsage = (reported: UsageMetadata | undefined): CallUsage | undefined => {
  if (!reported) return undefined;
  const cached = reported.input_token_details?.cache_read ?? 0;
  return {
    inputTokens: reported.input_tokens - cached,
    cachedInputTokens: cached,
    outputTokens: reported.output_tokens,
    estimated: false,
  };
};

const tokensIn = (parts: string[], model: string): number =>
  parts.reduce((sum, part) => sum + countTokens(part, model), 0);

/** The provider's figures, else our own count of the text sent and produced; nothing when nothing was produced. */
export const estimateUsage = (
  reported: UsageMetadata | undefined,
  counted: { model: string; input: string[]; output: string[] },
): CallUsage | undefined => {
  const usage = reportedUsage(reported);
  if (usage) return usage;
  const outputTokens = tokensIn(counted.output, counted.model);
  if (outputTokens === 0) return undefined;
  return {
    inputTokens: tokensIn(counted.input, counted.model),
    cachedInputTokens: 0,
    outputTokens,
    estimated: true,
  };
};

export const sumUsage = (a: CallUsage | undefined, b: CallUsage): CallUsage =>
  a
    ? {
        inputTokens: a.inputTokens + b.inputTokens,
        cachedInputTokens: a.cachedInputTokens + b.cachedInputTokens,
        outputTokens: a.outputTokens + b.outputTokens,
        estimated: a.estimated || b.estimated,
      }
    : b;

export const billedTokens = (usage: CallUsage | undefined): number | null =>
  usage ? usage.inputTokens + usage.cachedInputTokens + usage.outputTokens : null;
