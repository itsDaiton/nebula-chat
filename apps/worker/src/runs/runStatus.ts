import type { RunEndStatus } from '@nebula-chat/contracts';
import type { RunStateValues } from '@worker/runs/runState';

/** `completed` only when every part of the Run did its work; a forced handoff still answers, from partial findings. */
export const endStatusOf = (
  state: Pick<RunStateValues, 'missing' | 'failedDelegates' | 'ending'>,
  /** The wait for a Clarifying answer ran out. */
  timedOut: boolean,
): RunEndStatus =>
  state.missing.length > 0 ||
  state.failedDelegates.length > 0 ||
  state.ending !== 'handoff' ||
  timedOut
    ? 'partial'
    : 'completed';
