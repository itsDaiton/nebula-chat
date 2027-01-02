import { describe, expect, it } from 'vitest';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import { llmConfigFor, stepInput, toolLabel } from '@worker/runs/catalog/definition';
import type { AgentDefinition } from '@worker/runs/catalog/definition';

const anAgent = (overrides: Partial<AgentDefinition> = {}): AgentDefinition => ({
  name: 'analyst',
  label: 'Analyst',
  model: 'gpt-4o-mini',
  prompt: 'analyst',
  tools: [],
  parameters: { temperature: 0.3, maxOutput: 512 },
  ...overrides,
});

const keys = operatorKeyResolver({ openai: 'sk-test', anthropic: 'sk-ant-test' })({
  userId: 'user-1',
});

describe('llmConfigFor', () => {
  it("sends the Agent's Parameters, effort included", async () => {
    const parameters = { effort: 'none', temperature: 0, maxOutput: 512 } as const;

    expect(await llmConfigFor(anAgent({ model: 'gpt-6-luna', parameters }), keys)).toEqual({
      provider: 'openai',
      apiKey: 'sk-test',
      model: 'gpt-6-luna',
      parameters,
    });
  });
});

describe('stepInput', () => {
  it("records the Agent's Parameters", () => {
    expect(stepInput(anAgent(), 'system', 'human').parameters).toEqual({
      temperature: 0.3,
      maxOutput: 512,
    });
  });
});

describe('toolLabel', () => {
  it('labels a granted tool', () => {
    expect(toolLabel('web_search')).toBe('Searching the web');
  });

  it('falls back to the name a model gave for a tool it was not granted', () => {
    expect(toolLabel('made_up_tool')).toBe('made_up_tool');
    expect(toolLabel('toString')).toBe('toString');
  });
});
