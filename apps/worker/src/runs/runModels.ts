import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import type { LLMConfig } from '@worker/llm/createLLM';
import type { StructuredCall } from '@worker/llm/structuredOutput';

/** The model layer a Run calls through; tests script both. */
export type RunModels = {
  structured: StructuredCall;
  /** A chat model: tool-calling for the Orchestrator, plain for a delegate, streaming for the Output Agent. */
  chat: (config: LLMConfig) => BaseChatModel;
};
