import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { LangGraphRunnableConfig } from '@langchain/langgraph';
import { outputInput } from '@worker/agentIo/output';
import { callModel } from '@worker/llm/callModel';
import { EMPTY_REPLY_MESSAGE } from '@worker/replies/replyCopy';
import { estimateUsage } from '@worker/llm/callUsage';
import { streamModel } from '@worker/llm/streamModel';
import { AGENTS } from '@worker/runs/agentCatalog';
import { llmConfigFor, modelTargetOf, stepInput } from '@worker/runs/agentDefinition';
import { buildBrief } from '@worker/runs/brief';
import { findingsOf } from '@worker/runs/findings';
import type { RunGraphDeps } from '@worker/runs/nodes/runNodeDeps';
import type { RunStateValues } from '@worker/runs/runState';
import { runModelStep } from '@worker/runs/steps';

export const outputNode =
  (deps: RunGraphDeps) => async (state: RunStateValues, config: LangGraphRunnableConfig) => {
    const agent = AGENTS.output;
    const brief = state.brief ?? buildBrief(state.intake, state.missing, state.skipped);
    const system = deps.prompts[agent.prompt];
    const human = outputInput(brief, deps.message, findingsOf(state.messages, state.ending));
    const { output } = await runModelStep(
      deps,
      { phase: 'output', agent, input: stepInput(agent, system, human) },
      config,
      (reportUsage) =>
        callModel(modelTargetOf(agent), async () => {
          const model = deps.models.chat({
            ...(await llmConfigFor(agent, deps.keys)),
            streaming: true,
          });
          // Passing the config lets the graph's `messages` stream see each token.
          const { chunks } = await streamModel(
            model,
            [new SystemMessage(system), new HumanMessage(human)],
            {
              config,
              onEnd: ({ chunks: streamed, reported }) => {
                const usage = estimateUsage(reported, {
                  model: agent.model,
                  input: [system, human],
                  output: [streamed.join('')],
                });
                if (usage) reportUsage(usage);
              },
            },
          );
          const answer = chunks.join('');
          if (!answer.trim()) throw new Error(EMPTY_REPLY_MESSAGE);
          return { answer };
        }),
    );
    return { answer: output.answer };
  };
