import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import type { LangGraphRunnableConfig } from '@langchain/langgraph';
import { componentLogger, logEvent } from '@nebula-chat/otel';
import type { z } from 'zod';
import { llmConfigFor, stepInput } from '@worker/runs/catalog/definition';
import type { AgentDefinition } from '@worker/runs/catalog/definition';
import type { IntakeOutputs } from '@worker/runs/brief';
import type { RunGraphDeps } from '@worker/runs/nodes/runNodeDeps';
import { isRunFatal } from '@worker/runs/runErrors';
import type { RunStateValues } from '@worker/runs/graph/state';
import { executeModelStep } from '@worker/runs/steps/steps';

// A failing Intake Agent must not fail the graph step: its Step is recorded failed and its part of the Brief is missing.
export const intakeNode =
  <K extends keyof IntakeOutputs>(
    agent: AgentDefinition & { name: K },
    schema: z.ZodType<IntakeOutputs[K]>,
    input: (deps: RunGraphDeps) => string,
    deps: RunGraphDeps,
    // An Agent with nothing to do is skipped, not failed: the Run can still end `completed`.
    skipWhen: (deps: RunGraphDeps) => boolean = () => false,
  ) =>
  async (_state: RunStateValues, config: LangGraphRunnableConfig) => {
    if (skipWhen(deps)) return { skipped: [agent.name] };
    const system = deps.prompts[agent.prompt];
    const human = input(deps);
    try {
      const { output } = await executeModelStep(
        deps,
        { phase: 'intake', agent, input: stepInput(agent, system, human) },
        config,
        async (reportUsage) => {
          const { output: parsed, usage } = await deps.models.structured({
            ...(await llmConfigFor(agent, deps.keys)),
            name: agent.name,
            schema,
            messages: [new SystemMessage(system), new HumanMessage(human)],
            config,
          });
          if (usage) reportUsage(usage);
          return parsed;
        },
      );
      return { intake: { [agent.name]: output } };
    } catch (err) {
      // The Brief never goes on without a User's Own key that cannot serve.
      if (isRunFatal(err)) throw err;
      logEvent(
        componentLogger(deps.logger, 'chat'),
        'warn',
        'chat.run.step.failed',
        { err, 'nebula.agent.name': agent.name },
        `Intake Agent ${agent.name} failed; the Brief goes without it`,
      );
      return { missing: [agent.name] };
    }
  };
