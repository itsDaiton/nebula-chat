import { ChatAnthropic } from '@langchain/anthropic';
import { ChatOpenAI } from '@langchain/openai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODEL_CATALOG } from '@nebula-chat/contracts';
import { createLLM } from '@worker/llm/createLLM';
import type { LLMConfig } from '@worker/llm/createLLM';

const openai = (overrides: Partial<LLMConfig> = {}): LLMConfig => ({
  provider: 'openai',
  apiKey: 'sk-test',
  parameters: { maxOutput: 1024 },
  ...overrides,
});

const anthropic = (overrides: Partial<LLMConfig> = {}): LLMConfig => ({
  provider: 'anthropic',
  apiKey: 'sk-ant-test',
  parameters: { maxOutput: 1024 },
  ...overrides,
});

const openaiModel = (config: LLMConfig) => createLLM(config) as ChatOpenAI;

const anthropicModel = (config: LLMConfig) => createLLM(config) as ChatAnthropic;

describe('createLLM', () => {
  it('builds a ChatOpenAI for the openai provider', () => {
    expect(createLLM(openai())).toBeInstanceOf(ChatOpenAI);
  });

  it('builds a ChatAnthropic for the anthropic provider', () => {
    expect(createLLM(anthropic())).toBeInstanceOf(ChatAnthropic);
  });

  it.each(
    MODEL_CATALOG.filter(({ retired }) => !retired).flatMap(
      ({ id, provider, maxOutput, parameters: { effort } }) =>
        (effort?.levels ?? []).map((level) => ({ id, provider, maxOutput, level })),
    ),
  )('builds a request for $id at effort $level', ({ id, provider, maxOutput, level }) => {
    const model = createLLM({
      provider,
      apiKey: 'k',
      model: id,
      parameters: { effort: level, maxOutput },
    });

    expect(() => model.invocationParams({})).not.toThrow();
  });

  it('has a provider to build for every Model in the catalog', () => {
    for (const { id, provider } of MODEL_CATALOG) {
      expect(
        () => createLLM({ provider, apiKey: 'k', model: id, parameters: { maxOutput: 1 } }),
        id,
      ).not.toThrow();
    }
  });
});

// LangChain falls back to the provider's variable when it gets no key, which would bill the Operator for an Own key's call.
describe('createLLM with an Own key while the Operator key is in the environment', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('calls openai on the key it was given', () => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-operator');
    expect(openaiModel(openai({ apiKey: 'sk-own' })).apiKey).toBe('sk-own');
  });

  it('calls anthropic on the key it was given', () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-operator');
    expect(anthropicModel(anthropic({ apiKey: 'sk-ant-own' })).anthropicApiKey).toBe('sk-ant-own');
  });
});

describe('createLLM for openai', () => {
  // ChatOpenAI accepts `modelName` as a constructor alias but exposes the
  // resolved value as `model`; ChatAnthropic still exposes `modelName`.
  it("defaults to the provider's default model", () => {
    expect(openaiModel(openai()).model).toBe('gpt-6-luna');
  });

  it('honours an explicitly requested model', () => {
    expect(openaiModel(openai({ model: 'gpt-4o' })).model).toBe('gpt-4o');
  });

  it('asks the Responses API for the effort, with no temperature unless one is set', () => {
    const model = openaiModel(
      openai({ model: 'gpt-6-luna', parameters: { effort: 'high', maxOutput: 2048 } }),
    );

    expect(model.useResponsesApi).toBe(true);
    const request = model.invocationParams({});
    expect(request).toMatchObject({ reasoning: { effort: 'high' }, max_output_tokens: 2048 });
    expect(request.temperature).toBeUndefined();
  });

  it('sends effort none as none, beside the temperature it allows', () => {
    const parameters = { effort: 'none', temperature: 0, maxOutput: 2048 } as const;

    expect(
      openaiModel(openai({ model: 'gpt-6-luna', parameters })).invocationParams({}),
    ).toMatchObject({ reasoning: { effort: 'none' }, temperature: 0 });
  });

  it('sends a Model without reasoning no reasoning field, over the Responses API too', () => {
    const model = openaiModel(
      openai({ model: 'gpt-4o', parameters: { temperature: 0.7, maxOutput: 16_384 } }),
    );

    expect(model.useResponsesApi).toBe(true);
    const request = model.invocationParams({});
    expect(request).toMatchObject({ temperature: 0.7, max_output_tokens: 16_384 });
    expect(request).not.toHaveProperty('reasoning');
    expect(request).toMatchObject({ include: undefined });
  });

  it('keeps replies out of OpenAI’s storage, so reasoning comes back encrypted for the next tool turn', () => {
    const parameters = { effort: 'low', maxOutput: 2048 } as const;

    expect(
      openaiModel(openai({ model: 'gpt-6-luna', parameters })).invocationParams({}),
    ).toMatchObject({ store: false, include: ['reasoning.encrypted_content'] });
  });

  it('defaults streaming to off', () => {
    expect(openaiModel(openai()).streaming).toBe(false);
  });

  it('enables streaming when asked', () => {
    expect(openaiModel(openai({ streaming: true })).streaming).toBe(true);
  });
});

describe('createLLM for anthropic', () => {
  it("defaults to the provider's default model", () => {
    expect(anthropicModel(anthropic()).modelName).toBe('claude-haiku-5-5');
  });

  it('honours an explicitly requested model', () => {
    expect(anthropicModel(anthropic({ model: 'claude-3-opus-20240229' })).modelName).toBe(
      'claude-3-opus-20240229',
    );
  });

  it('sends the effort in the output config, with the adaptive thinking of a Model that thinks by default', () => {
    const parameters = { effort: 'xhigh', maxOutput: 64_000 } as const;
    const request = anthropicModel(
      anthropic({ model: 'claude-haiku-5-5', parameters }),
    ).invocationParams({});

    expect(request).toMatchObject({
      output_config: { effort: 'xhigh' },
      thinking: { type: 'adaptive' },
      max_tokens: 64_000,
    });
    expect(request.temperature).toBeUndefined();
  });

  it('does not turn thinking on for a Model that takes a temperature beside its effort', () => {
    const parameters = { effort: 'high', temperature: 0.7, maxOutput: 128_000 } as const;
    const request = anthropicModel(
      anthropic({ model: 'claude-sonnet-4-6', parameters }),
    ).invocationParams({});

    expect(request).toMatchObject({ output_config: { effort: 'high' }, temperature: 0.7 });
    expect(request.thinking).toBeUndefined();
  });

  it('turns thinking off for effort none, which is no level of its own', () => {
    const parameters = { effort: 'none', maxOutput: 64_000 } as const;
    const request = anthropicModel(
      anthropic({ model: 'claude-haiku-5-5', parameters }),
    ).invocationParams({});

    expect(request).toMatchObject({ thinking: { type: 'disabled' }, max_tokens: 64_000 });
    expect(request.output_config).toBeUndefined();
  });

  it('sends a temperature, 0 included, to a Model without effort', () => {
    const request = anthropicModel(
      anthropic({ model: 'claude-haiku-4-5', parameters: { temperature: 0, maxOutput: 64_000 } }),
    ).invocationParams({});

    expect(request.temperature).toBe(0);
    expect(request.output_config).toBeUndefined();
    expect(request.thinking).toBeUndefined();
  });

  it('always streams: the SDK refuses an unstreamed call at a Model’s full max output', () => {
    expect(anthropicModel(anthropic()).streaming).toBe(true);
  });
});
