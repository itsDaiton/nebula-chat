import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { getModel } from '@nebula-chat/contracts';
import type { ReplyUsage } from '@nebula-chat/contracts';
import { logEvent } from '@nebula-chat/otel';
import type { Logger } from '@nebula-chat/otel';
import { billedTokens, estimateUsage } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import { countTokens } from '@worker/llm/countTokens';
import { createLLM } from '@worker/llm/createLLM';
import type { LLMConfig } from '@worker/llm/createLLM';
import { toLangchainHistory } from '@worker/llm/history';
import type { HistoryMessage } from '@worker/llm/history';
import { packHistory } from '@worker/llm/packHistory';
import { streamModel } from '@worker/llm/streamModel';

export type ChatStreamConfig = Omit<LLMConfig, 'model'> & {
  model: string;
  systemPrompt: string;
  history: HistoryMessage[];
  userMessage: string;
  logger: Logger;
  /** Aborts the model call mid-stream; `streamChat` then rejects and reports no usage. */
  signal?: AbortSignal;
};

type ChatStreamCallbacks = {
  onToken: (token: string) => void;
  /** What the call used, for the ledger: once it ends, stopped or failed too, unless it never streamed. */
  onCallUsage: (usage: CallUsage) => void;
};

type StreamedChat = {
  /** The provider's figure, else our estimate. */
  usage: ReplyUsage;
  /** The provider ended the reply at a token limit, so its text is incomplete. */
  cutOff: boolean;
  /** How many history Messages `packHistory` kept for the call. */
  contextMessages: number;
};

export type StreamChat = (
  config: ChatStreamConfig,
  callbacks: ChatStreamCallbacks,
) => Promise<StreamedChat>;

export const streamChat: StreamChat = async (config, { onToken, onCallUsage }) => {
  const { history, userMessage, systemPrompt, logger, model, signal, ...llmConfig } = config;
  const startMs = Date.now();

  const genAi = {
    'gen_ai.provider.name': llmConfig.provider,
    'gen_ai.request.model': model,
  };

  // `debug`, since the caller writes the one `info` summary.
  logEvent(logger, 'debug', 'llm.stream.started', genAi, `LLM stream started · ${model}`);

  const catalogModel = getModel(model);
  const reservedOutputTokens = Math.max(catalogModel.maxOutput, llmConfig.maxTokens ?? 0);
  const maxInputTokens = catalogModel.contextWindow - reservedOutputTokens;

  const trimmedHistory = packHistory(toLangchainHistory(history), {
    maxInputTokens,
    model,
    systemPrompt,
    userMessage,
  });

  const llm = createLLM({ ...llmConfig, model, streaming: true });
  const messages = [
    new SystemMessage(systemPrompt),
    ...trimmedHistory,
    new HumanMessage(userMessage),
  ];

  const input = [systemPrompt, userMessage, ...trimmedHistory.map((m) => m.text)];

  let callUsage: CallUsage | undefined;
  const { end } = await streamModel(llm, messages, {
    ...(signal && { config: { signal } }),
    onToken,
    onEnd: ({ chunks: streamed, reported }) => {
      callUsage = estimateUsage(reported, { model, input, output: streamed });
      if (callUsage) onCallUsage(callUsage);
    },
  });

  // One figure for the stream event, the Message and the ledger: the provider's, else our estimate.
  // A call that produced nothing has no usage to bill, so the event carries the prompt alone.
  const promptTokens = callUsage
    ? callUsage.inputTokens + callUsage.cachedInputTokens
    : input.reduce((sum, part) => sum + countTokens(part, model), 0);
  const completionTokens = callUsage?.outputTokens ?? 0;
  const totalTokens = billedTokens(callUsage) ?? promptTokens;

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
    `LLM stream finished · ${model} · ${totalTokens} tokens`,
  );
  return {
    usage: { promptTokens, completionTokens, totalTokens },
    cutOff: end === 'cutOff',
    contextMessages: trimmedHistory.length,
  };
};
