import { StepGroup } from '@/modules/runs/components/steps/StepGroup';
import { StepList } from '@/modules/runs/components/steps/StepList';
import type { RunStep, RunStepsProps } from '@/modules/runs/types/types';
import { groupSteps } from '@/modules/runs/utils/steps/group';
import { cn } from '@/shared/utils/cn';

/** A Run's Steps, as the chat card and the Inspector both list them: grouped once it has a turn, else flat. */
export const RunSteps = <T extends RunStep>({
  steps,
  className,
  ...listProps
}: RunStepsProps<T>) => {
  const groups = groupSteps(steps);
  if (groups.length === 0) return null;

  return (
    <div className={cn('text-base [--step-row:30px] max-sm:[--step-row:34px]', className)}>
      {groups.some(({ kind }) => kind === 'turn') ? (
        groups.map((group) => <StepGroup key={group.key} group={group} {...listProps} />)
      ) : (
        <StepList rows={groups.flatMap(({ rows }) => rows)} {...listProps} />
      )}
    </div>
  );
};
