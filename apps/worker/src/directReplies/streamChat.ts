import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { DEFAULT_MODELS, findModel } from '@nebula-chat/contracts';
import type { ReplyUsage } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { estimateUsage } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import { countTokens } from '@worker/llm/countTokens';
import { createLLM } from '@worker/llm/createLLM';
import type { LLMConfig } from '@worker/llm/createLLM';
import { toLangchainHistory } from '@worker/llm/history';
import type { HistoryMessage } from '@worker/llm/history';
import { getMessageContentText, packHistory } from '@worker/llm/packHistory';
import { streamModel } from '@worker/llm/streamModel';

export type ChatStreamConfig = LLMConfig & {
  systemPrompt: string;
  history: HistoryMessage[];
  userMessage: string;
  logger?: Logger;
  /** Aborts the model call mid-stream; `streamChat` then rejects and reports no usage. */
  signal?: AbortSignal;
};

export type ChatStreamCallbacks = {
  onToken: (token: string) => void;
  /** The reply stream's usage, counted by us. */
  onUsage: (usage: ReplyUsage) => void;
  /** What the call used, for the ledger: once it ends, stopped or failed too, unless it never streamed. */
  onCallUsage?: (usage: CallUsage) => void;
  /** How many history Messages `packHistory` kept for the call. */
  onContext?: (contextMessages: number) => void;
};

const DEFAULT_MAX_INPUT_TOKENS = 8_000;

export const streamChat = async (
  config: ChatStreamConfig,
  callbacks: ChatStreamCallbacks,
): Promise<void> => {
  const { history, userMessage, systemPrompt, logger, model, signal, ...llmConfig } = config;
  const startMs = Date.now();

  const resolvedModel = model ?? DEFAULT_MODELS[llmConfig.provider];
  const genAi = {
    'gen_ai.provider.name': llmConfig.provider,
    'gen_ai.request.model': resolvedModel,
  };

  // `debug`, since the caller writes the one `info` summary.
  if (logger) {
    logEvent(logger, 'debug', 'llm.stream.started', genAi, `LLM stream started · ${resolvedModel}`);
  }

  const catalogModel = findModel(resolvedModel);
  const reservedOutputTokens = catalogModel
    ? Math.max(catalogModel.maxOutput, llmConfig.maxTokens ?? 0)
    : 0;
  const maxInputTokens = catalogModel
    ? catalogModel.contextWindow - reservedOutputTokens
    : DEFAULT_MAX_INPUT_TOKENS;

  const trimmedHistory = packHistory(toLangchainHistory(history), {
    maxInputTokens,
    model: resolvedModel,
    systemPrompt,
    userMessage,
  });

  callbacks.onContext?.(trimmedHistory.length);

  const llm = createLLM({ ...llmConfig, model: resolvedModel, streaming: true });
  const messages = [
    new SystemMessage(systemPrompt),
    ...trimmedHistory,
    new HumanMessage(userMessage),
  ];

  const historyTexts = trimmedHistory.map(getMessageContentText);
  const input = [systemPrompt, userMessage, ...historyTexts];
  const promptTokens = input.reduce((sum, part) => sum + countTokens(part, resolvedModel), 0);

  const { chunks } = await streamModel(llm, messages, {
    ...(signal && { config: { signal } }),
    onToken: callbacks.onToken,
    onEnd: ({ chunks: streamed, reported }) => {
      const usage = estimateUsage(reported, {
        model: resolvedModel,
        input,
        output: streamed,
      });
      if (usage) callbacks.onCallUsage?.(usage);
    },
  });

  const completionTokens = chunks.reduce((sum, c) => sum + countTokens(c, resolvedModel), 0);
  const totalTokens = promptTokens + completionTokens;
  callbacks.onUsage({ promptTokens, completionTokens, totalTokens });

  if (logger) {
    logEvent(
      logger,
      'debug',
      'llm.stream.finished',
      {
        ...genAi,
        'gen_ai.usage.input_tokens': promptTokens,
        'gen_ai.usage.output_tokens': completionTokens,
        'nebula.duration_ms': Date.now() - startMs,
      },
      `LLM stream finished · ${resolvedModel} · ${totalTokens} tokens`,
    );
  }
};
