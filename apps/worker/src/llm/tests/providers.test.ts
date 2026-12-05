import { describe, expect, it } from 'vitest';
import { MODEL_CATALOG } from '@nebula-chat/contracts';
import { PROVIDERS } from '@worker/llm/providers';

describe('PROVIDERS', () => {
  it('has an entry for every provider a catalog Model names', () => {
    for (const { provider } of MODEL_CATALOG) expect(PROVIDERS[provider]).toBeDefined();
  });

  it('asks each provider’s own model list, with its own key header', () => {
    expect(PROVIDERS.openai.keyCheckRequest('sk-x')).toEqual([
      'https://api.openai.com/v1/models',
      { headers: { Authorization: 'Bearer sk-x' } },
    ]);
    expect(PROVIDERS.anthropic.keyCheckRequest('sk-ant-x')).toEqual([
      'https://api.anthropic.com/v1/models',
      { headers: { 'x-api-key': 'sk-ant-x', 'anthropic-version': '2023-06-01' } },
    ]);
  });
});
