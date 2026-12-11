import { AIMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { createAgent, createMiddleware } from 'langchain';
import { llmConfigFor } from '@worker/runs/agentDefinition';
import { AGENTS, DELEGATES } from '@worker/runs/agentCatalog';
import { ASK_USER, askUserTool } from '@worker/runs/askUserTool';
import { delegateTool } from '@worker/runs/delegates/delegateTool';
import { createDelegateCall } from '@worker/runs/orchestrator/delegateCall';
import type { LoopOutcome, OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import { endsBeforeTurn, executeTurn } from '@worker/runs/orchestrator/turn';
import { errorToolMessage } from '@worker/runs/toolResults';

// A turn is three graph steps (hook, model, tools); the turn cap ends the loop well before this backstop.
const recursionLimitFor = (turnCap: number): number => (turnCap + 1) * 5;

// Only the first askUser call of a Run runs; a re-run of that same call after a resume is still the first.
const isFirstAsk = (messages: BaseMessage[], toolCallId: string): boolean =>
  messages
    .filter(AIMessage.isInstance)
    .flatMap((m) => m.tool_calls ?? [])
    .find((c) => c.name === ASK_USER)?.id === toolCallId;

// A `createAgent` loop whose only tools are the delegate Agents; its middleware records Steps and enforces the limits.
// The loop's model, and so its key, is loaded once per execution of the node: a resume or a retry loads it again.
export const createOrchestrator = async (deps: OrchestratorDeps) => {
  const { limits, runId } = deps;
  const outcome: LoopOutcome = { ending: 'handoff', failedDelegates: [] };
  const callDelegate = createDelegateCall(deps, outcome);

  const runControl = createMiddleware({
    name: 'RunControl',
    beforeModel: {
      canJumpTo: ['end'],
      hook: async (state) =>
        (await endsBeforeTurn(deps, outcome, state.messages)) ? { jumpTo: 'end' } : undefined,
    },
    wrapModelCall: (request, handler) => executeTurn(deps, request, async () => handler(request)),
    wrapToolCall: async (request, handler) => {
      const { toolCall } = request;
      if (toolCall.name === ASK_USER && !isFirstAsk(request.state.messages, toolCall.id ?? '')) {
        return errorToolMessage(
          toolCall,
          'Not run: you already asked your one question in this Run.',
        );
      }
      const delegate = DELEGATES.find((d) => d.name === toolCall.name);
      if (!delegate) return handler(request);
      return callDelegate(
        delegate,
        toolCall,
        request,
        async () => (await handler(request)) as never,
      );
    },
  });

  const loop = createAgent({
    model: deps.models.chat(await llmConfigFor(AGENTS.orchestrator, deps.keys)),
    tools: [
      ...DELEGATES.map((delegate) =>
        delegateTool(delegate, {
          ...deps,
          timeoutMs: limits.delegateTimeoutMs,
          toolCallCap: limits.delegateToolCallCap,
        }),
      ),
      askUserTool({ runId, saveQuestion: deps.saveQuestion }),
    ] as StructuredToolInterface[],
    systemPrompt: deps.prompts[AGENTS.orchestrator.prompt],
    middleware: [runControl],
  });

  return {
    loop,
    recursionLimit: recursionLimitFor(limits.turnCap),
    ending: () => outcome.ending,
    failedDelegates: () => outcome.failedDelegates,
  };
};
