import type { ToolMessage } from '@langchain/core/messages';
import type { ToolCall } from '@langchain/core/messages/tool';
import pLimit from 'p-limit';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { CallUsage } from '@worker/llm/callUsage';
import type { DelegateDefinition } from '@worker/runs/catalog/definition';
import type { LoopOutcome, OrchestratorDeps } from '@worker/runs/orchestrator/deps';
import { trackOwnFailure } from '@worker/runs/ownFailure';
import { isRunFatal } from '@worker/runs/runErrors';
import { nearBudget } from '@worker/runs/runLimits';
import { delegateStepId, turnStepId } from '@worker/runs/steps/stepId';
import { executeModelStep } from '@worker/runs/steps/steps';
import { errorToolMessage } from '@worker/runs/toolResults';
import { turnsIn } from '@worker/runs/steps/turns';

// The call's arguments come from the model, so `task` may be anything.
const taskOf = ({ args }: ToolCall): string =>
  typeof args['task'] === 'string' ? args['task'] : '';

/** Runs one delegate Agent as a Step; its own failure goes back to the Orchestrator as a result, the Run's never does. */
export const createDelegateCall = (deps: OrchestratorDeps, outcome: LoopOutcome) => {
  // Bounds the delegates in flight at once, whatever one turn asks for.
  const slots = pLimit(deps.limits.parallelDelegates);

  return async (
    delegate: DelegateDefinition,
    toolCall: ToolCall,
    request: {
      state: { messages: Parameters<typeof turnsIn>[0] };
      runtime: Parameters<typeof executeModelStep>[2];
    },
    run: () => Promise<ToolMessage>,
  ): Promise<ToolMessage> => {
    if (nearBudget(deps.limits, deps.tally.used())) {
      return errorToolMessage(toolCall, 'Not run: the Run budget is nearly spent.');
    }
    const toolCallId = toolCall.id ?? '';
    const turn = turnsIn(request.state.messages);
    const own = trackOwnFailure();
    try {
      const { output } = await slots(() =>
        executeModelStep(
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
              task: taskOf(toolCall),
            },
            persist: (result: ToolMessage) => ({ result: result.text }),
          },
          request.runtime,
          async (reportUsage) => {
            const result = await own.run(run);
            const usage = result.artifact as CallUsage | undefined;
            if (usage) reportUsage(usage);
            return result;
          },
        ),
      );
      return output;
    } catch (err) {
      // A stopped Run stops here too, as does a fatal Own key failure or a failure of our own plumbing
      // rather than the Agent's call: only the Agent's own failure is the Orchestrator's to work around.
      if (request.runtime.signal?.aborted || isRunFatal(err) || !own.owns(err)) throw err;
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
