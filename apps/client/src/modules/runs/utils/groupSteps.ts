import type { RunStep, StepGroup, StepRow } from '@/modules/runs/types/types';

// Intake Agents and a turn's Delegate Agents run side by side; tool calls and everything else run in sequence.
const runsInParallel = ({ phase }: RunStep) => phase === 'intake' || phase === 'delegate';

const kindOf = ({ phase }: RunStep): StepGroup['kind'] =>
  phase === 'intake' || phase === 'output' ? phase : 'turn';

// Intake first, the turns in order, the answer last.
const rankOf = ({ kind, turn }: StepGroup) => {
  if (kind === 'intake') return -1;
  return kind === 'output' ? Infinity : turn;
};

// A Step whose parent has not arrived yet is listed at the top level until it does.
const toRows = <T extends RunStep>(steps: T[]): StepRow<T>[] => {
  const ids = new Set(steps.map(({ id }) => id));
  const childrenOf = (parentId: string | null, depth: number): StepRow<T>[] =>
    steps
      .filter(({ parentStepId }) =>
        parentId === null
          ? parentStepId === null || !ids.has(parentStepId)
          : parentStepId === parentId,
      )
      .flatMap((step) => [{ step, depth }, ...childrenOf(step.id, depth + 1)]);
  return childrenOf(null, 0);
};

/** A Run's Steps as every view lists them: Intake, each Orchestrator turn, then the answer, children under their parent. */
export const groupSteps = <T extends RunStep>(steps: T[]): StepGroup<T>[] => {
  const byKey = new Map<string, [T, ...T[]]>();
  for (const step of steps) {
    const kind = kindOf(step);
    const key = kind === 'turn' ? `turn-${step.turn}` : kind;
    const members = byKey.get(key);
    if (members) members.push(step);
    else byKey.set(key, [step]);
  }
  return [...byKey.entries()]
    .map(([key, members]) => {
      const [first] = members;
      const parallel = members.filter(runsInParallel).length;
      return {
        key,
        kind: kindOf(first),
        turn: first.turn,
        parallel: parallel > 1 ? parallel : 0,
        rows: toRows(members),
      };
    })
    .sort((a, b) => rankOf(a) - rankOf(b));
};
