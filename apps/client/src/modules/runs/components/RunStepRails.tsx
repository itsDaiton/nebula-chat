import { STEP_INDENT } from '@/modules/runs/utils/stepIndent';
import type { RunStepRailsProps } from '@/modules/runs/types/types';

// The middle of the parent's icon, which its children's line comes down from.
const railLeft = (depth: number) => (depth - 1) * STEP_INDENT + 7;

/** The elbow joining a Step to its parent, and the lines running on down to Steps listed below it. */
export const RunStepRails = ({ depth, rails }: RunStepRailsProps) => {
  if (depth === 0) return null;

  return (
    <>
      <span
        className="absolute -top-[3px] h-[calc(var(--step-row)/2+3px)] w-2.5 rounded-bl-sm border-b border-l border-border-strong"
        style={{ left: railLeft(depth) }}
      />
      {rails.map((rail) => (
        <span
          key={rail}
          className="absolute -top-[3px] -bottom-1 border-l border-border-strong"
          style={{ left: railLeft(rail) }}
        />
      ))}
    </>
  );
};
