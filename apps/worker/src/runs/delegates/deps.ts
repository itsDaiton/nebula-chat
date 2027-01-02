import type { Prompts } from '@worker/llm/prompts';
import type { Toolbox } from '@worker/runs/catalog/definition';
import type { RunModels } from '@worker/runs/runModels';
import type { StepContext } from '@worker/runs/steps/steps';

export type DelegateToolDeps = StepContext & {
  models: RunModels;
  prompts: Prompts;
  timeoutMs: number;
  toolbox: Toolbox;
  /** The tool calls one delegate execution may make; past it the delegate answers with what it has. */
  toolCallCap: number;
};
