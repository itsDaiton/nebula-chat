import { END, START, StateGraph } from '@langchain/langgraph';
import type { LangGraphRunnableConfig } from '@langchain/langgraph';
import { languageSchema } from '@worker/agentIo/language';
import { sessionInput, sessionSchema } from '@worker/agentIo/session';
import { AGENTS } from '@worker/runs/agentCatalog';
import { buildBrief } from '@worker/runs/brief';
import { intakeNode } from '@worker/runs/nodes/intakeNode';
import { orchestratorNode } from '@worker/runs/nodes/orchestratorNode';
import { outputNode } from '@worker/runs/nodes/outputNode';
import type { RunGraphDeps } from '@worker/runs/nodes/runNodeDeps';
import { OUTPUT_NODE, RunState } from '@worker/runs/runState';
import type { RunStateValues } from '@worker/runs/runState';

// Intake fans out and in to the Brief, the Orchestrator delegates turn by turn, the Output Agent answers.
export const createRunGraph = (deps: RunGraphDeps) => {
  const sessionNode = intakeNode(
    AGENTS.session,
    sessionSchema,
    (d) => sessionInput(d.history, d.message),
    deps,
  );
  return new StateGraph(RunState)
    .addNode(
      'language',
      intakeNode(AGENTS.language, languageSchema, (d) => d.message, deps),
    )
    .addNode('session', async (state: RunStateValues, config: LangGraphRunnableConfig) =>
      // A first message has no earlier conversation to summarise.
      deps.history.length === 0 ? { skipped: [AGENTS.session.name] } : sessionNode(state, config),
    )
    .addNode('buildBrief', async (state: RunStateValues) => {
      const brief = buildBrief(state.intake, state.missing, state.skipped);
      await deps.saveBrief(brief);
      return { brief };
    })
    .addNode('orchestrator', orchestratorNode(deps))
    .addNode(OUTPUT_NODE, outputNode(deps))
    .addEdge(START, 'language')
    .addEdge(START, 'session')
    .addEdge(['language', 'session'], 'buildBrief')
    .addEdge('buildBrief', 'orchestrator')
    .addEdge('orchestrator', OUTPUT_NODE)
    .addEdge(OUTPUT_NODE, END);
};
