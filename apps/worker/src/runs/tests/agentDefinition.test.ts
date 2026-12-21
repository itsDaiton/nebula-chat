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
  parameters: { temperature: 0.3, maxOutput: 512 },
  ...overrides,
});

const keys = operatorKeyResolver({ openai: 'sk-test', anthropic: 'sk-ant-test' })({
  userId: 'user-1',
});

describe('llmConfigFor', () => {
  it("sends the Agent's temperature and max output", async () => {
    expect(await llmConfigFor(anAgent(), keys)).toMatchObject({ temperature: 0.3, maxTokens: 512 });
  });

  it('keeps an explicit temperature of 0', async () => {
    const agent = anAgent({ parameters: { temperature: 0 } });

    expect(await llmConfigFor(agent, keys)).toHaveProperty('temperature', 0);
  });

  it('sends nothing for a Parameter the Agent leaves unset', async () => {
    const config = await llmConfigFor(anAgent({ parameters: {} }), keys);

    expect(config).not.toHaveProperty('temperature');
    expect(config).not.toHaveProperty('maxTokens');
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
