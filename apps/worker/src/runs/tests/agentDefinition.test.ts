import { describe, expect, it } from 'vitest';
import { operatorKeyResolver } from '@worker/llm/tests/keyFakes';
import { llmConfigFor, stepInput, toolLabel } from '@worker/runs/agentDefinition';
import type { AgentDefinition } from '@worker/runs/agentDefinition';

const anAgent = (overrides: Partial<AgentDefinition> = {}): AgentDefinition => ({
  name: 'analyst',
  label: 'Analyst',
  model: 'gpt-4o-mini',
  prompt: 'analyst',
  tools: [],
  parameters: { temperature: 0.3, maxTokens: 512 },
  ...overrides,
});

const keys = operatorKeyResolver({ openai: 'sk-test', anthropic: 'sk-ant-test' })({
  userId: 'user-1',
});

describe('llmConfigFor', () => {
  it("passes the Agent's temperature to a Model that accepts it", async () => {
    expect(await llmConfigFor(anAgent(), keys)).toMatchObject({ temperature: 0.3, maxTokens: 512 });
  });

  it('keeps an explicit temperature of 0', async () => {
    const agent = anAgent({ parameters: { temperature: 0 } });

    expect(await llmConfigFor(agent, keys)).toHaveProperty('temperature', 0);
  });

  it('drops the temperature for a Model that fixes it, keeping the other parameters', async () => {
    const config = await llmConfigFor(anAgent({ model: 'gpt-5-mini' }), keys);

    expect(config).not.toHaveProperty('temperature');
    expect(config).toMatchObject({ model: 'gpt-5-mini', maxTokens: 512 });
  });
});

describe('stepInput', () => {
  it("records the Agent's parameters when the Model honours them", () => {
    expect(stepInput(anAgent(), 'system', 'human').parameters).toEqual({
      temperature: 0.3,
      maxTokens: 512,
    });
  });

  it('records the parameters actually sent, without the temperature the Model cannot take', () => {
    const input = stepInput(anAgent({ model: 'gpt-5-mini' }), 'system', 'human');

    expect(input.parameters).toEqual({ maxTokens: 512 });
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
