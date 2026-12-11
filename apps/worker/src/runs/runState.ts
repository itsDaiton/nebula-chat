import type { BaseMessage } from '@langchain/core/messages';
import { Annotation, messagesStateReducer } from '@langchain/langgraph';
import type { Brief, IntakeOutputs } from '@worker/runs/brief';
import type { LoopEnding } from '@worker/runs/findings';

// The Output node's name: the stream mapping forwards only its tokens.
export const OUTPUT_NODE = 'output';

export const RunState = Annotation.Root({
  // The Orchestrator's conversation: the Brief, its turns and its delegates' results.
  messages: Annotation<BaseMessage[]>({ reducer: messagesStateReducer, default: () => [] }),
  // Each Intake Agent's output under its name; the parallel nodes each add their own.
  intake: Annotation<Partial<IntakeOutputs>>({
    reducer: (all, next) => ({ ...all, ...next }),
    default: () => ({}),
  }),
  // The Intake Agents that failed, so the Brief is partial and the Run ends `partial`.
  missing: Annotation<string[]>({ reducer: (all, next) => all.concat(next), default: () => [] }),
  // The Intake Agents with nothing to do: not a failure, so the Run can still end `completed`.
  skipped: Annotation<string[]>({ reducer: (all, next) => all.concat(next), default: () => [] }),
  brief: Annotation<Brief | null>({ reducer: (_, next) => next, default: () => null }),
  // How the Orchestrator's loop ended: anything but its own handoff ends the Run `partial`.
  ending: Annotation<LoopEnding | null>({ reducer: (_, next) => next, default: () => null }),
  // The delegate Agents whose Step failed: the Orchestrator carried on, but the Run ends `partial`.
  failedDelegates: Annotation<string[]>({ reducer: (_, next) => next, default: () => [] }),
  answer: Annotation<string>({ reducer: (_, next) => next, default: () => '' }),
});

export type RunStateValues = typeof RunState.State;

// The Brief node is the only way into the Orchestrator and Output nodes, so it is always there by then.
export const briefOf = (state: RunStateValues): Brief => {
  if (!state.brief) throw new Error('The Brief is read before the Brief node has run.');
  return state.brief;
};
