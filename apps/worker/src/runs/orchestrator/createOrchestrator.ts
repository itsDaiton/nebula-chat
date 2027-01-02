import { AIMessage, ToolMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import type { StructuredToolInterface } from '@langchain/core/tools';
import { createAgent, createMiddleware } from 'langchain';
import { llmConfigFor } from '@worker/runs/catalog/definition';
import { AGENTS, DELEGATES } from '@worker/runs/catalog/catalog';
import { ASK_USER, askUserTool, UNANSWERED } from '@worker/runs/question/askUser';
import { delegateTool } from '@worker/runs/delegates/delegateTool';
import { createDelegateCall } from '@worker/runs/orchestrator/delegateCall';
import type { LoopOutcome, OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import { endsBeforeTurn, executeTurn } from '@worker/runs/orchestrator/turn';
import { errorToolMessage } from '@worker/runs/toolResults';

// A turn is three graph steps (hook, model, tools); the turn cap ends the loop well before this backstop.
const recursionLimitFor = (turnCap: number): number => (turnCap + 1) * 5;

// Decided from the messages alone, so the re-run of the call being answered after a resume passes again: it has no result yet.
const askRefusal = (messages: BaseMessage[], toolCallId: string): string | undefined => {
  const calls = messages
    .filter(AIMessage.isInstance)
    .find((m) => m.tool_calls?.some((c) => c.id === toolCallId))?.tool_calls;
  if (messages.some((m) => ToolMessage.isInstance(m) && m.text === UNANSWERED)) {
    return 'Not run: the user is not answering. Carry on without asking, stating any assumption you make.';
  }
  if (calls?.find((c) => c.name === ASK_USER)?.id !== toolCallId) {
    return 'Not run: ask one question at a time. You may ask again after reading the answer.';
  }
  return undefined;
};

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
      const refusal =
        toolCall.name === ASK_USER
          ? askRefusal(request.state.messages, toolCall.id ?? '')
          : undefined;
      if (refusal) return errorToolMessage(toolCall, refusal);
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
