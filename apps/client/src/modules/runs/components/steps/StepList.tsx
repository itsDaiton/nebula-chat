import { RunStep } from '@/modules/runs/components/steps/RunStep';
import type { RunStep as Step, StepListProps } from '@/modules/runs/types/types';
import { stepRails } from '@/modules/runs/utils/steps/rails';

export const StepList = <T extends Step>({ rows, ...stepProps }: StepListProps<T>) => (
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
