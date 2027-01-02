import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { tool } from '@langchain/core/tools';
import type { ToolRuntime } from '@langchain/core/tools';
import { z } from 'zod';
import { callModel } from '@worker/llm/callModel';
import { agentReturnedNothing } from '@worker/replies/replyCopy';
import { withTimeoutSignal } from '@worker/web/deadline';
import { estimateUsage, usageOf } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import { llmConfigFor, modelTargetOf } from '@worker/runs/catalog/definition';
import type { DelegateDefinition } from '@worker/runs/catalog/definition';
import type { DelegateToolDeps } from '@worker/runs/delegates/deps';
import { executeToolLoop } from '@worker/runs/delegates/toolLoop';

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
        const { signal } = withTimeoutSignal(deps.timeoutMs, config.signal);
        const { text, usage } = await executeToolLoop(agent, deps, task, config, signal);
        if (!text.trim()) throw new Error(agentReturnedNothing(agent.name));
        return [text, usage];
      }
      const system = deps.prompts[agent.prompt];
      // The timeout starts once the call leaves the process-wide queue, so waiting there costs it nothing.
      const reply = await callModel(modelTargetOf(agent), async () => {
        const { signal } = withTimeoutSignal(deps.timeoutMs, config.signal);
        return deps.models
          .chat(await llmConfigFor(agent, deps.keys))
          .invoke([new SystemMessage(system), new HumanMessage(task)], { signal });
      });
      const usage = estimateUsage(usageOf(reply), {
        model: agent.model,
        input: [system, task],
        output: [reply.text],
      });
      if (!reply.text.trim()) throw new Error(agentReturnedNothing(agent.name));
      return [reply.text, usage];
    },
    {
      name: agent.name,
      description: agent.description,
      schema: taskSchema,
      responseFormat: 'content_and_artifact',
    },
  );
