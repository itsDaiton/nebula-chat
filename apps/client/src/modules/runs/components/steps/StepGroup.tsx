import { StepList } from '@/modules/runs/components/steps/StepList';
import type { RunStep, StepGroupProps } from '@/modules/runs/types/types';
import { resources } from '@/resources';

const { groups } = resources.runs;

/** Intake, one Orchestrator turn or the answer, under its title. */
export const StepGroup = <T extends RunStep>({ group, ...listProps }: StepGroupProps<T>) => {
  const { kind, turn, parallel, rows } = group;
  const title = kind === 'turn' ? groups.turn(turn) : groups[kind];

  return (
    <section aria-label={title}>
      <h3 className="pt-3.5 pb-1 text-xs text-muted-foreground">
        {title}
        {parallel > 0 && <span className="sr-only">{groups.parallel(parallel)}</span>}
      </h3>
      <StepList rows={rows} {...listProps} />
    </section>
  );
};
