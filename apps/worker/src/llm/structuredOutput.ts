import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { AIMessage, BaseMessage } from '@langchain/core/messages';
import type { RunnableConfig } from '@langchain/core/runnables';
import { DEFAULT_MODELS } from '@nebula-chat/contracts';
import type { z } from 'zod';
import { callModel } from '@worker/llm/callModel';
import { reportedUsage } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import { createLLM } from '@worker/llm/createLLM';
import type { LLMConfig } from '@worker/llm/createLLM';

export type StructuredRequest<T> = LLMConfig & {
  /** Names the output for the provider's tool call. */
  name: string;
  schema: z.ZodType<T>;
  messages: BaseMessage[];
  /** The graph's config, so the call's callbacks reach the graph's stream. */
  config?: RunnableConfig;
};

export type StructuredResult<T> = { output: T; usage: CallUsage | undefined };

/** One structured-output model call; tests inject a scripted one in its place. */
export type StructuredCall = <T extends Record<string, unknown>>(
  request: StructuredRequest<T>,
) => Promise<StructuredResult<T>>;

export const invokeStructured = async <T extends Record<string, unknown>>(
  request: StructuredRequest<T>,
  createModel: (config: LLMConfig) => BaseChatModel = createLLM,
): Promise<StructuredResult<T>> => {
  const { name, schema, messages, config, ...llmConfig } = request;
  const runnable = createModel(llmConfig).withStructuredOutput(schema, { name, includeRaw: true });
  const { raw, parsed } = await callModel(
    { provider: llmConfig.provider, model: llmConfig.model ?? DEFAULT_MODELS[llmConfig.provider] },
    () => runnable.invoke(messages, config),
  );
  // A reply the provider's parser could not read arrives as `parsed: null`.
  const output = schema.parse(parsed);
  // Billed tokens come only from the provider here: a structured reply is not streamed, so there is nothing to count.
  return { output, usage: reportedUsage((raw as AIMessage).usage_metadata) };
};
