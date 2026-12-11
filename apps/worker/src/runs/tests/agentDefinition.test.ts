import { describe, expect, it } from 'vitest';
import { toolLabel } from '@worker/runs/agentDefinition';

describe('toolLabel', () => {
  it('labels a granted tool', () => {
    expect(toolLabel('web_search')).toBe('Searching the web');
  });

  it('falls back to the name a model gave for a tool it was not granted', () => {
    expect(toolLabel('made_up_tool')).toBe('made_up_tool');
    expect(toolLabel('toString')).toBe('toString');
  });
});
