import { HumanMessage } from '@langchain/core/messages';
import type { LangGraphRunnableConfig } from '@langchain/langgraph';
import { orchestratorInput } from '@worker/agentIo/orchestrator';
import { buildBrief } from '@worker/runs/brief';
import { createOrchestrator } from '@worker/runs/orchestrator/createOrchestrator';
import type { RunGraphDeps } from '@worker/runs/nodes/runNodeDeps';
import type { RunStateValues } from '@worker/runs/runState';

// The Orchestrator's agent runs nested in this node, sharing the Run's checkpointer and abort signal.
export const orchestratorNode =
  (deps: RunGraphDeps) => async (state: RunStateValues, config: LangGraphRunnableConfig) => {
    const brief = state.brief ?? buildBrief(state.intake, state.missing, state.skipped);
    const orchestrator = await createOrchestrator(deps);
    // The node's own checkpoint id would make the nested loop replay its done tasks instead of resuming them.
    const configurable = Object.fromEntries(
      Object.entries(config.configurable ?? {}).filter(([key]) => key !== 'checkpoint_id'),
    );
    const result = await orchestrator.loop.invoke(
      { messages: [new HumanMessage(orchestratorInput(brief, deps.message))] },
      { ...config, configurable, recursionLimit: orchestrator.recursionLimit },
    );
    return {
      messages: result.messages,
      ending: orchestrator.ending(),
      failedDelegates: orchestrator.failedDelegates(),
    };
  };
