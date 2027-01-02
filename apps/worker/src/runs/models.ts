import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { LLMConfig } from '@worker/llm/create';
import type { StructuredCall } from '@worker/llm/structuredOutput';

/** The model layer a Run calls through; tests script both. */
export type RunModels = {
  structured: StructuredCall;
  /** A chat model: tool-calling for the Orchestrator, plain for a delegate, streaming for the Output Agent. */
  chat: (config: LLMConfig) => BaseChatModel;
};

/** The same models with every call sent to `baseUrl`, so no Agent can miss it. */
export const modelsAt = (models: RunModels, baseUrl: string | undefined): RunModels => ({
  structured: (request) => models.structured({ ...request, baseUrl }),
  chat: (config) => models.chat({ ...config, baseUrl }),
});
