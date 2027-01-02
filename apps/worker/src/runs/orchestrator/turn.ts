import { AIMessage, ToolMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { callModel } from '@worker/llm/callModel';
import { estimateUsage, usageOf } from '@worker/llm/callUsage';
import { modelTargetOf } from '@worker/runs/catalog/definition';
import { AGENTS } from '@worker/runs/catalog/catalog';
import type { LoopOutcome, OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import { nearBudget } from '@worker/runs/runLimits';
import { turnStepId } from '@worker/runs/steps/stepId';
import { executeModelStep } from '@worker/runs/steps/steps';
import { turnsIn } from '@worker/runs/steps/turns';

const agent = AGENTS.orchestrator;

const transcript = (messages: BaseMessage[]) =>
  messages.map((m) => ({
    type: m.type,
    content: m.text,
    ...(AIMessage.isInstance(m) && m.tool_calls?.length ? { toolCalls: m.tool_calls } : {}),
    ...(ToolMessage.isInstance(m) ? { toolCallId: m.tool_call_id } : {}),
  }));

/** Whether the loop ends before this turn: its cap or the Run budget. It ends rather than throws, so the Output Agent still answers. */
export const endsBeforeTurn = async (
  deps: OrchestratorDeps,
  outcome: LoopOutcome,
  messages: BaseMessage[],
): Promise<boolean> => {
  await deps.checkCancelled();
  if (turnsIn(messages) >= deps.limits.turnCap) outcome.ending = 'turn-cap';
  else if (nearBudget(deps.limits, deps.tally.used())) outcome.ending = 'budget';
  else return false;
  return true;
};

/** One Orchestrator model call as a Step under its turn. */
export const executeTurn = async (
  deps: OrchestratorDeps,
  request: { messages: BaseMessage[]; runtime: Parameters<typeof executeModelStep>[2] },
  handler: () => Promise<AIMessage>,
): Promise<AIMessage> => {
  const system = deps.prompts[agent.prompt];
  const turn = turnsIn(request.messages) + 1;
  const { output } = await executeModelStep(
    deps,
    {
      phase: 'orchestrator',
      agent,
      id: turnStepId(deps.runId, turn),
      turn,
      input: {
        model: agent.model,
        parameters: agent.parameters,
        system,
        messages: transcript(request.messages),
      },
      persist: (reply: AIMessage) => ({ content: reply.text, toolCalls: reply.tool_calls }),
    },
    request.runtime,
    async (reportUsage) => {
      const reply = await callModel(modelTargetOf(agent), handler);
      const usage = estimateUsage(usageOf(reply), {
        model: agent.model,
        input: [[system, ...request.messages.map((m) => m.text)].join('\n')],
        output: [reply.text + JSON.stringify(reply.tool_calls ?? [])],
      });
      if (usage) reportUsage(usage);
      return reply;
    },
  );
  return output;
};
