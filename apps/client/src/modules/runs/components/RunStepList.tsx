import { RunStep } from '@/modules/runs/components/RunStep';
import type { RunStep as Step, RunStepListProps } from '@/modules/runs/types/types';
import { stepRails } from '@/modules/runs/utils/stepRails';

export const RunStepList = <T extends Step>({ rows, ...stepProps }: RunStepListProps<T>) => (
  <ul>
    {rows.map(({ step, depth }, index) => (
      <RunStep
        key={step.id}
        step={step}
        depth={depth}
        rails={stepRails(rows, index)}
        {...stepProps}
      />
    ))}
  </ul>
);
