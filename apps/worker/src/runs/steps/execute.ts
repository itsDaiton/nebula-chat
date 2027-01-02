import type { LangGraphRunnableConfig } from '@langchain/langgraph';
import { getModel } from '@nebula-chat/contracts';
import type { ReplyStreamEvent, StepPhase } from '@nebula-chat/contracts';
import { toErrorEnvelope } from '@nebula-chat/errors';
import type { Logger } from '@nebula-chat/otel';
import { agentStepId } from '@worker/runs/steps/ids';
import { scrubError } from '@worker/modelCalls/scrubError';
import type { KeyResolver } from '@worker/ownKeys/resolver';
import type { AgentDefinition } from '@worker/runs/catalog/definition';
import type { ModelCallLedger } from '@worker/modelCalls/ledger';
import { recordModelCall } from '@worker/modelCalls/record';
import { billedTokens } from '@worker/llm/callUsage';
import type { CallUsage } from '@worker/llm/callUsage';
import type { StepStore } from '@worker/runs/stores/step/store';
import type { TokenTally } from '@worker/runs/tokenTally';

export type StepContext = {
  runId: string;
  userId: string;
  sessionId: string;
  steps: StepStore;
  ledger: ModelCallLedger;
  logger: Logger;
  keys: KeyResolver;
  /** Answered by a Mock Session's script, so its Model calls are recorded free. */
  mock: boolean;
  tally: TokenTally;
};

export type ModelStep<T> = {
  phase: StepPhase;
  agent: AgentDefinition;
  input: unknown;
  /** The Step's id; derived from the Run, phase and Agent when omitted. */
  id?: string;
  turn?: number;
  parentStepId?: string | null;
  /** What is persisted as the Step's output, when not the call's result itself. */
  persist?: (output: T) => unknown;
};

// A Step's lifecycle: persisted `running`, announced, then finished either way; a failure is rethrown.
const runStep = async <T>(
  ctx: StepContext,
  step: {
    id: string;
    phase: StepPhase;
    name: string;
    label: string;
    turn: number;
    parentStepId: string | null;
    input: unknown;
    persist: ((output: T) => unknown) | undefined;
    /** What the Step used, read once it has finished. */
    tokens: () => number | null;
  },
  config: Pick<LangGraphRunnableConfig, 'writer'>,
  body: (attempt: number) => Promise<T>,
): Promise<{ output: T; tokens: number }> => {
  const { id, phase, name, label, turn, parentStepId, input } = step;
  const emit = (event: ReplyStreamEvent): void => config.writer?.(event);
  const attempt = await ctx.steps.start({
    id,
    runId: ctx.runId,
    phase,
    name,
    turn,
    parentStepId,
    input,
  });
  emit({
    type: 'step-started',
    stepId: id,
    attempt,
    phase,
    agent: name,
    label,
    turn,
    parentStepId,
  });
  try {
    const output = await body(attempt);
    const tokens = step.tokens();
    await ctx.steps.finish(id, {
      status: 'completed',
      output: step.persist ? step.persist(output) : output,
      tokens,
    });
    emit({ type: 'step-finished', stepId: id, status: 'completed' });
    ctx.tally.add(tokens ?? 0);
    return { output, tokens: tokens ?? 0 };
  } catch (error) {
    // Before the Step, the checkpoint and the logs see it: provider text can echo a key.
    scrubError(error, ctx.keys);
    // A failed or stopped call still spent what it reported.
    const tokens = step.tokens();
    ctx.tally.add(tokens ?? 0);
    await ctx.steps.finish(id, { status: 'failed', error: toErrorEnvelope(error), tokens });
    emit({ type: 'step-finished', stepId: id, status: 'failed' });
    throw error;
  }
};

/** Runs one model-calling Step: persisted, announced and its Model call recorded; a failure is recorded, then rethrown. */
export const executeModelStep = async <T>(
  ctx: StepContext,
  step: ModelStep<T>,
  config: Pick<LangGraphRunnableConfig, 'writer' | 'signal'>,
  call: (reportUsage: (usage: CallUsage) => void) => Promise<T>,
): Promise<{ output: T; tokens: number }> => {
  const { phase, agent, input, turn = 0, parentStepId = null } = step;
  const id = step.id ?? agentStepId(ctx.runId, phase, agent.name);
  const { provider } = getModel(agent.model);
  let usage: CallUsage | undefined;
  return runStep(
    ctx,
    {
      id,
      phase,
      name: agent.name,
      label: agent.label,
      turn,
      parentStepId,
      input,
      persist: step.persist,
      tokens: () => billedTokens(usage),
    },
    config,
    (attempt) =>
      recordModelCall(
        ctx.ledger,
        ctx.logger,
        {
          // A re-run is a second, billed call, so it gets its own ledger row.
          idempotencyKey: `${id}:${attempt}`,
          userId: ctx.userId,
          sessionId: ctx.sessionId,
          runId: ctx.runId,
          stepId: id,
          agent: agent.name,
          provider,
          ownKey: ctx.keys.isOwn(provider),
          mock: ctx.mock,
          model: agent.model,
          parameters: agent.parameters,
        },
        (reportUsage) =>
          ctx.keys.guard(provider, () =>
            call((reported) => {
              usage = reported;
              reportUsage(reported);
            }),
          ),
        config.signal && { signal: config.signal },
      ),
  );
};

/** Runs one tool call as a `tool` Step under the delegate that made it; it uses no tokens of its own. */
export const executeToolStep = <T>(
  ctx: StepContext,
  step: {
    id: string;
    name: string;
    label: string;
    turn: number;
    parentStepId: string;
    input: unknown;
    persist: (output: T) => unknown;
  },
  config: Pick<LangGraphRunnableConfig, 'writer'>,
  call: () => Promise<T>,
): Promise<{ output: T; tokens: number }> =>
  runStep(ctx, { ...step, phase: 'tool', tokens: () => null }, config, call);
