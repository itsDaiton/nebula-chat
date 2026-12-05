import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { DEFAULT_MODELS, findModel } from '@nebula-chat/contracts';
import type { ModelProvider } from '@nebula-chat/contracts';
import { PROVIDERS } from '@worker/llm/providers';

export type LLMConfig = {
  provider: ModelProvider;
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  streaming?: boolean;
};

const DEFAULT_TEMPERATURE = 0.7;

/** A Model that fixes `temperature` rejects any value, so none is sent, not even the default. */
export const acceptsTemperature = (model: string): boolean =>
  findModel(model)?.supportsTemperature !== false;

export const createLLM = (config: LLMConfig): BaseChatModel => {
  const provider = PROVIDERS[config.provider];
  if (!provider) throw new Error(`Unsupported provider: ${String(config.provider)}`);
  const model = config.model ?? DEFAULT_MODELS[config.provider];
  return provider.createClient({
    apiKey: config.apiKey,
    model,
    sampling: {
      ...(acceptsTemperature(model) && { temperature: config.temperature ?? DEFAULT_TEMPERATURE }),
      ...(config.maxTokens !== undefined && { maxTokens: config.maxTokens }),
    },
    streaming: config.streaming ?? false,
  });
};
