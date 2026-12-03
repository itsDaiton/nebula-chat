import { AIMessage, HumanMessage } from '@langchain/core/messages';
import type { BaseMessage, ToolMessage } from '@langchain/core/messages';
import type { ToolRuntime } from '@langchain/core/tools';
import { createAgent, createMiddleware, toolCallLimitMiddleware } from 'langchain';
import type { AgentMiddleware } from 'langchain';
import { callModel } from '@worker/llm/callModel';
import { estimateUsage, sumUsage } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import { llmConfigFor, modelTargetOf, TOOL_LABELS } from '@worker/runs/agentDefinition';
import type { DelegateDefinition, ToolName } from '@worker/runs/agentDefinition';
import type { DelegateToolDeps } from '@worker/runs/delegates/delegateTool';
import { delegateStepId, toolStepId } from '@worker/runs/stepId';
import { runToolStep } from '@worker/runs/steps';
import { errorToolMessage } from '@worker/runs/toolResults';
import { turnsIn } from '@worker/runs/turns';
import { WebToolError } from '@worker/web/webToolError';

// A tool's failure goes back to the delegate as a typed error result; only a stopped Run stops the loop.
const toolErrorResult = (err: unknown, toolCall: { id?: string; name: string }): ToolMessage =>
  errorToolMessage(
    toolCall,
    JSON.stringify(
      err instanceof WebToolError
        ? { error: err.code, message: err.message }
        : { error: 'tool-failed', message: `The ${toolCall.name} tool failed.` },
    ),
  );

/** The delegate's own `createAgent` loop over its granted tools; each tool call is a Step under the delegate's. */
export const runToolLoop = async (
  agent: DelegateDefinition,
  deps: DelegateToolDeps,
  task: string,
  runtime: ToolRuntime<{ messages: BaseMessage[] }>,
  signal: AbortSignal,
): Promise<{ text: string; usage: CallUsage | undefined }> => {
  const system = deps.prompts[agent.prompt];
  // The Orchestrator's tool-call id names the delegate's Step, as in its own middleware.
  const parentStepId = delegateStepId(deps.runId, runtime.toolCallId);
  const turn = turnsIn(runtime.state.messages);
  let usage: CallUsage | undefined;

  const stepRecorder = createMiddleware({
    name: 'DelegateSteps',
    wrapModelCall: async (request, handler) => {
      const used = request.messages
        .filter(AIMessage.isInstance)
        .flatMap((m) => m.tool_calls ?? []).length;
      // At the cap it is offered no tools, so its next reply is its answer from what it has.
      const capped = used >= deps.toolCallCap ? { ...request, tools: [] } : request;
      const reply = await callModel(modelTargetOf(agent), async () => handler(capped));
      const called = estimateUsage(reply.usage_metadata, {
        model: agent.model,
        input: [[system, ...request.messages.map((m) => m.text)].join('\n')],
        output: [reply.text + JSON.stringify(reply.tool_calls ?? [])],
      });
      if (called) usage = sumUsage(usage, called);
      return reply;
    },
    wrapToolCall: async (request, handler) => {
      const { toolCall } = request;
      const name = toolCall.name as ToolName;
      let toolError: unknown;
      try {
        const { output } = await runToolStep(
          deps,
          {
            id: toolStepId(deps.runId, toolCall.id ?? ''),
            name,
            label: TOOL_LABELS[name] ?? name,
            turn,
            parentStepId,
            input: toolCall.args,
            persist: (result: ToolMessage) => ({ result: result.text }),
          },
          // The inner loop's own runtime has no writer; the delegate's carries Step events to the Run's stream.
          runtime.writer ? { writer: runtime.writer } : {},
          async () => {
            try {
              return (await handler(request)) as ToolMessage;
            } catch (err) {
              toolError = err;
              throw err;
            }
          },
        );
        return output;
      } catch (err) {
        // A stopped Run, or a Step that could not be recorded, fails the delegate; only the tool's own failure is its to handle.
        if (signal.aborted || err !== toolError) throw err;
        return toolErrorResult(err, toolCall);
      }
    },
  });

  // No checkpointer: its tools only read, so a crash re-runs the delegate whole rather than resuming inside it.
  const loop = createAgent({
    model: deps.models.chat(await llmConfigFor(agent, deps.keys)),
    tools: agent.tools.map((name) => deps.toolbox[name]),
    systemPrompt: system,
    middleware: [
      stepRecorder,
      // Refuses the calls in one reply that would pass the cap. Its zod v3 state schema fails our
      // exactOptionalPropertyTypes, hence the casts.
      toolCallLimitMiddleware({
        runLimit: deps.toolCallCap,
        exitBehavior: 'continue',
      } as never) as unknown as AgentMiddleware,
    ],
    checkpointer: false,
  });
  const result = await loop.invoke(
    { messages: [new HumanMessage(task)] },
    // The Run's stream config carries the Step events up; the cap's turns plus a final answer bound the loop.
    {
      ...(runtime.callbacks ? { callbacks: runtime.callbacks } : {}),
      ...(runtime.configurable ? { configurable: runtime.configurable } : {}),
      signal,
      recursionLimit: (deps.toolCallCap + 3) * 3,
    },
  );
  const reply = result.messages.findLast(AIMessage.isInstance);
  return { text: reply?.text ?? '', usage };
};
