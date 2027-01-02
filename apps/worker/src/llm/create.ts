import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { DEFAULT_MODELS } from '@nebula-chat/contracts';
import type { ModelProvider, ResolvedParameters } from '@nebula-chat/contracts';
import { PROVIDERS } from '@worker/llm/providers';

export type LLMConfig = {
  provider: ModelProvider;
  apiKey: string;
  model?: string;
  /** Already checked against the Model by `resolveParameters`; sent as they are. */
  parameters: ResolvedParameters;
  streaming?: boolean;
  /** Where the client sends its calls; the provider's own address when absent. */
  baseUrl?: string | undefined;
};

export const createLLM = ({
  provider,
  apiKey,
  model = DEFAULT_MODELS[provider],
  parameters,
  streaming = false,
  baseUrl,
}: LLMConfig): BaseChatModel =>
  PROVIDERS[provider].createClient({ apiKey, model, parameters, streaming, baseUrl });
