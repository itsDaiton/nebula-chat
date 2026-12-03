import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { tool } from '@langchain/core/tools';
import type { ToolRuntime } from '@langchain/core/tools';
import { z } from 'zod';
import { callModel } from '@worker/llm/callModel';
import { estimateUsage } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import type { Prompts } from '@worker/llm/prompts';
import { llmConfigFor, modelTargetOf } from '@worker/runs/agentDefinition';
import type { DelegateDefinition, Toolbox } from '@worker/runs/agentDefinition';
import { runToolLoop } from '@worker/runs/delegates/toolLoop';
import type { RunModels } from '@worker/runs/runModels';
import type { StepContext } from '@worker/runs/steps';

export type DelegateToolDeps = StepContext & {
  models: RunModels;
  prompts: Prompts;
  timeoutMs: number;
  toolbox: Toolbox;
  /** The tool calls one delegate execution may make; past it the delegate answers with what it has. */
  toolCallCap: number;
};

const taskSchema = z.object({
  task: z
    .string()
    .min(1)
    .describe('The whole task, self-contained: the Agent sees nothing else of the Run'),
});

// A delegate with no tools is one plain model call; with tools, its own loop. Its answer is the tool result,
// its usage the artifact the Step recorder reads.
export const delegateTool = (agent: DelegateDefinition, deps: DelegateToolDeps) =>
  tool(
    async (
      { task },
      config: ToolRuntime<{ messages: BaseMessage[] }>,
    ): Promise<[string, CallUsage | undefined]> => {
      if (agent.tools.length > 0) {
        const timeout = AbortSignal.timeout(deps.timeoutMs);
        const signal = config.signal ? AbortSignal.any([config.signal, timeout]) : timeout;
        const { text, usage } = await runToolLoop(agent, deps, task, config, signal);
        if (!text.trim()) throw new Error(`The ${agent.name} Agent returned nothing.`);
        return [text, usage];
      }
      const system = deps.prompts[agent.prompt];
      // The timeout starts once the call leaves the process-wide queue, so waiting there costs it nothing.
      const reply = await callModel(modelTargetOf(agent), async () => {
        const timeout = AbortSignal.timeout(deps.timeoutMs);
        const signal = config.signal ? AbortSignal.any([config.signal, timeout]) : timeout;
        return deps.models
          .chat(await llmConfigFor(agent, deps.keys))
          .invoke([new SystemMessage(system), new HumanMessage(task)], { signal });
      });
      const usage = estimateUsage(reply.usage_metadata, {
        model: agent.model,
        input: [system, task],
        output: [reply.text],
      });
      if (!reply.text.trim()) throw new Error(`The ${agent.name} Agent returned nothing.`);
      return [reply.text, usage];
    },
    {
      name: agent.name,
      description: agent.description,
      schema: taskSchema,
      responseFormat: 'content_and_artifact',
    },
  );
