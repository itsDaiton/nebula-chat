import { ChatAnthropic } from '@langchain/anthropic';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { ChatOpenAI } from '@langchain/openai';
import type { ModelProvider } from '@nebula-chat/contracts';

/** What every provider's client takes; `sampling` is the temperature and token cap that were asked for. */
type ClientOptions = {
  apiKey: string;
  model: string;
  sampling: { temperature?: number; maxTokens?: number };
  streaming: boolean;
};

type ProviderEntry = {
  /** The Operator key's variable, read by `env.ts`. */
  envName: 'OPENAI_API_KEY' | 'ANTHROPIC_API_KEY';
  createClient: (options: ClientOptions) => BaseChatModel;
  /** The model-list request that tells whether a key works; it costs nothing, unlike a completion. */
  keyCheckRequest: (apiKey: string) => [url: string, init: RequestInit];
};

// Everything the worker knows about one provider lives here: a new provider is a type error until it has an entry.
export const PROVIDERS: Record<ModelProvider, ProviderEntry> = {
  openai: {
    envName: 'OPENAI_API_KEY',
    createClient: ({ apiKey, model, sampling, streaming }) =>
      new ChatOpenAI({ openAIApiKey: apiKey, modelName: model, ...sampling, streaming }),
    keyCheckRequest: (apiKey) => [
      'https://api.openai.com/v1/models',
      { headers: { Authorization: `Bearer ${apiKey}` } },
    ],
  },
  anthropic: {
    envName: 'ANTHROPIC_API_KEY',
    createClient: ({ apiKey, model, sampling, streaming }) =>
      new ChatAnthropic({ anthropicApiKey: apiKey, modelName: model, ...sampling, streaming }),
    keyCheckRequest: (apiKey) => [
      'https://api.anthropic.com/v1/models',
      { headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' } },
    ],
  },
};
