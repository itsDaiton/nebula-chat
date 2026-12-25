import type { Model } from '@/libs/api/generated/model/model';
import type { ModelCatalog } from '@/libs/api/generated/model/modelCatalog';
import type { ModelId } from '@/libs/api/generated/model/modelId';

const prices = { input: 1, cachedInput: 0.5, output: 4 };

const openai = (
  id: ModelId,
  label: string,
  contextWindow: number,
  maxOutput: number,
  retired = false,
  premium = false,
) => ({
  id,
  label,
  provider: 'openai' as const,
  contextWindow,
  maxOutput,
  parameters: { temperature: { min: 0, max: 2 } },
  retired,
  premium,
  prices,
});

/** A small catalog in the shape `GET /api/models` serves. */
export const testCatalog: ModelCatalog = {
  version: '2026-01-01-11111111-1111-4111-8111-111111111111',
  hash: 'a'.repeat(64),
  defaultModels: { openai: 'gpt-4o-mini', anthropic: 'claude-3-5-haiku-20241022' },
  models: [
    openai('gpt-4.1', 'GPT-4.1', 1_047_576, 32_768),
    openai('gpt-4.1-mini', 'GPT-4.1 mini', 1_047_576, 32_768),
    openai('gpt-4o', 'GPT-4o', 128_000, 16_384),
    openai('gpt-4o-mini', 'GPT-4o mini', 128_000, 16_384),
    openai('gpt-5', 'GPT-5', 400_000, 128_000),
    openai('gpt-5-mini', 'GPT-5 mini', 400_000, 128_000),
    openai('gpt-4-turbo', 'GPT-4 Turbo', 128_000, 4_096, true),
    {
      id: 'claude-3-5-haiku-20241022',
      label: 'Claude 3.5 Haiku',
      provider: 'anthropic',
      contextWindow: 200_000,
      maxOutput: 8_192,
      parameters: { temperature: { min: 0, max: 1 } },
      retired: false,
      premium: false,
      prices,
    },
    {
      id: 'claude-fable-5-2',
      label: 'Claude Fable 5.2',
      provider: 'anthropic',
      contextWindow: 1_000_000,
      maxOutput: 128_000,
      parameters: {
        effort: { levels: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'high' },
      },
      retired: false,
      premium: true,
      prices,
    },
  ],
};

const withEffort = (
  id: ModelId,
  label: string,
  provider: Model['provider'],
  effort?: NonNullable<Model['parameters']['effort']>,
): Model => ({
  id,
  label,
  provider,
  contextWindow: 1_000_000,
  maxOutput: 128_000,
  parameters: effort ? { effort } : {},
  retired: false,
  premium: false,
  prices,
});

/** Models that differ in the effort they take: six levels, five with a default above medium, and none. */
export const effortCatalog: ModelCatalog = {
  ...testCatalog,
  defaultModels: { openai: 'gpt-6-luna' },
  models: [
    withEffort('gpt-6-luna', 'GPT-6 Luna', 'openai', {
      levels: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
      default: 'medium',
    }),
    withEffort('claude-sonnet-5-5', 'Claude Sonnet 5.5', 'anthropic', {
      levels: ['low', 'medium', 'high', 'xhigh', 'max'],
      default: 'high',
    }),
    withEffort('claude-haiku-4-5', 'Claude Haiku 4.5', 'anthropic'),
  ],
};
