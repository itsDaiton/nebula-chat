import type { StructuredToolInterface } from '@langchain/core/tools';
import type { z } from 'zod';
import { getModel } from '@nebula-chat/contracts';
import { acceptsTemperature } from '@worker/llm/createLLM';
import type { LLMConfig } from '@worker/llm/createLLM';
import type { KeyResolver } from '@worker/ownKeys/keyResolver';
import type { agentDefinitionSchema, toolNameSchema } from '@worker/runs/agentCatalog';

/** The tools an Agent may be granted; only delegates are, so the Orchestrator never calls one itself. */
export type ToolName = z.infer<typeof toolNameSchema>;

/** Every tool, built once from config: a delegate is given the ones it is granted. */
export type Toolbox = Record<ToolName, StructuredToolInterface>;

const TOOL_LABELS: Record<ToolName, string> = {
  web_search: 'Searching the web',
  web_fetch: 'Reading a page',
};

// A model can name a tool it was not granted, so the label falls back to the name it gave.
export const toolLabel = (name: string): string =>
  Object.hasOwn(TOOL_LABELS, name) ? TOOL_LABELS[name as ToolName] : name;

/** A named, predefined role (GLOSSARY.md): checked into the Agent catalog, never invented at run time. */
export type AgentDefinition = z.infer<typeof agentDefinitionSchema>;

/** An Agent the Orchestrator may delegate to: it sees the Agent as a tool described by `description`. */
export type DelegateDefinition = AgentDefinition & { description: string };

// Agents state the temperature they would like; the catalog says whether the Model takes it.
const sentParameters = ({ model, parameters }: AgentDefinition): Partial<typeof parameters> => {
  const sent: Partial<typeof parameters> = { ...parameters };
  if (!acceptsTemperature(model)) delete sent.temperature;
  return sent;
};

/** Who serves the Agent's Model, for the model-call span and slot. */
export const modelTargetOf = (agent: AgentDefinition) => ({
  provider: getModel(agent.model).provider,
  model: agent.model,
});

export const llmConfigFor = async (
  agent: AgentDefinition,
  keys: KeyResolver,
): Promise<LLMConfig> => {
  const { provider } = getModel(agent.model);
  return {
    provider,
    apiKey: await keys.keyFor(provider),
    model: agent.model,
    ...sentParameters(agent),
  };
};

// Everything the model was sent, so a Step can be inspected on its own.
export const stepInput = (agent: AgentDefinition, system: string, human: string) => ({
  model: agent.model,
  parameters: sentParameters(agent),
  system,
  human,
});
