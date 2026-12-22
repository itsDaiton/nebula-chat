import { ChatAnthropic } from '@langchain/anthropic';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { ChatOpenAI } from '@langchain/openai';
import type { ModelProvider, ResolvedParameters } from '@nebula-chat/contracts';

/** What every provider's client takes; each entry translates `parameters` into its provider's own fields. */
type ClientOptions = {
  apiKey: string;
  model: string;
  parameters: ResolvedParameters;
  streaming: boolean;
};

type ProviderEntry = {
  /** The Operator key's variable, read by `env.ts`. */
  envName: 'OPENAI_API_KEY' | 'ANTHROPIC_API_KEY';
  createClient: (options: ClientOptions) => BaseChatModel;
  /** The model-list request that tells whether a key works; it costs nothing, unlike a completion. */
  keyCheckRequest: (apiKey: string) => [url: string, init: RequestInit];
};

type AnthropicEffort = Exclude<NonNullable<ResolvedParameters['effort']>, 'none' | 'minimal'>;

// `none` is not a level Anthropic has but thinking turned off; the catalog lists it only where a Model allows that.
const anthropicEffort = (
  effort: ResolvedParameters['effort'],
): { thinking?: { type: 'disabled' }; outputConfig?: { effort: AnthropicEffort } } => {
  if (effort === undefined) return {};
  if (effort === 'none') return { thinking: { type: 'disabled' } };
  if (effort === 'minimal') throw new Error('Anthropic has no effort level minimal');
  return { outputConfig: { effort } };
};

// Everything the worker knows about one provider lives here: a new provider is a type error until it has an entry.
export const PROVIDERS: Record<ModelProvider, ProviderEntry> = {
  openai: {
    envName: 'OPENAI_API_KEY',
    createClient: ({ apiKey, model, parameters: { effort, temperature, maxOutput }, streaming }) =>
      new ChatOpenAI({
        apiKey,
        modelName: model,
        useResponsesApi: true,
        // Sends `store: false`: the Responses API, unlike Chat Completions, keeps every reply unless told not to.
        zdrEnabled: true,
        maxTokens: maxOutput,
        streaming,
        ...(temperature !== undefined && { temperature }),
        // Nothing is stored, so a tool loop carries its own reasoning back, encrypted.
        ...(effort && {
          reasoning: { effort },
          modelKwargs: { include: ['reasoning.encrypted_content'] },
        }),
      }),
    keyCheckRequest: (apiKey) => [
      'https://api.openai.com/v1/models',
      { headers: { Authorization: `Bearer ${apiKey}` } },
    ],
  },
  anthropic: {
    envName: 'ANTHROPIC_API_KEY',
    createClient: ({ apiKey, model, parameters: { effort, temperature, maxOutput } }) =>
      new ChatAnthropic({
        anthropicApiKey: apiKey,
        modelName: model,
        maxTokens: maxOutput,
        // Always: the SDK refuses an unstreamed call whose max output could take it past ten minutes.
        streaming: true,
        ...(temperature !== undefined && { temperature }),
        ...anthropicEffort(effort),
      }),
    keyCheckRequest: (apiKey) => [
      'https://api.anthropic.com/v1/models',
      { headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' } },
    ],
  },
};
