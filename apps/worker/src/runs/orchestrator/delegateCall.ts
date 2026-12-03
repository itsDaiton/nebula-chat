import type { ToolMessage } from '@langchain/core/messages';
import type { ToolCall } from '@langchain/core/messages/tool';
import pLimit from 'p-limit';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { CallUsage } from '@worker/llm/callUsage';
import type { DelegateDefinition } from '@worker/runs/agentDefinition';
import type { LoopOutcome, OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import { isRunFatal } from '@worker/runs/runErrors';
import { nearBudget } from '@worker/runs/runLimits';
import { delegateStepId, turnStepId } from '@worker/runs/stepId';
import { runModelStep } from '@worker/runs/steps';
import { errorToolMessage } from '@worker/runs/toolResults';
import { turnsIn } from '@worker/runs/turns';

/** Runs one delegate Agent as a Step; its own failure goes back to the Orchestrator as a result, the Run's never does. */
export const createDelegateCall = (deps: OrchestratorDeps, outcome: LoopOutcome) => {
  // Bounds the delegates in flight at once, whatever one turn asks for.
  const slots = pLimit(deps.limits.parallelDelegates);

  return async (
    delegate: DelegateDefinition,
    toolCall: ToolCall,
    request: {
      state: { messages: Parameters<typeof turnsIn>[0] };
      runtime: Parameters<typeof runModelStep>[2];
    },
    run: () => Promise<ToolMessage>,
  ): Promise<ToolMessage> => {
    if (nearBudget(deps.limits, deps.tally.tokens)) {
      return errorToolMessage(toolCall, 'Not run: the Run budget is nearly spent.');
    }
    const toolCallId = toolCall.id ?? '';
    const turn = turnsIn(request.state.messages);
    let delegateError: unknown;
    const task = typeof toolCall.args['task'] === 'string' ? toolCall.args['task'] : '';
    try {
      const { output } = await slots(() =>
        runModelStep(
          deps,
          {
            phase: 'delegate',
            agent: delegate,
            id: delegateStepId(deps.runId, toolCallId),
            turn,
            parentStepId: turnStepId(deps.runId, turn),
            input: {
              toolCallId,
              model: delegate.model,
              parameters: delegate.parameters,
              system: deps.prompts[delegate.prompt],
              task,
            },
            persist: (result: ToolMessage) => ({ result: result.text }),
          },
          request.runtime,
          async (reportUsage) => {
            try {
              const result = await run();
              const usage = result.artifact as CallUsage | undefined;
              if (usage) reportUsage(usage);
              return result;
            } catch (err) {
              delegateError = err;
              throw err;
            }
          },
        ),
      );
      return output;
    } catch (err) {
      // A stopped Run stops here too, as does a fatal Own key failure or a failure of our own plumbing
      // rather than the Agent's call: only the Agent's own failure is the Orchestrator's to work around.
      if (request.runtime.signal?.aborted || isRunFatal(err) || err !== delegateError) throw err;
      outcome.failedDelegates.push(delegate.name);
      const result = err instanceof Error && err.name === 'TimeoutError' ? 'timed out' : 'failed';
      logEvent(
        componentLogger(deps.logger, 'chat'),
        'warn',
        'chat.run.step.failed',
        { err, 'nebula.agent.name': delegate.name },
        `Delegate Agent ${delegate.name} ${result}; the Orchestrator carries on`,
      );
      return errorToolMessage(
        toolCall,
        `The ${delegate.name} Agent ${result} and returned no result.`,
      );
    }
  };
};
