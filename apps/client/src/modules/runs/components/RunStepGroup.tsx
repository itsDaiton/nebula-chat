import { RunStepList } from '@/modules/runs/components/RunStepList';
import type { RunStep, RunStepGroupProps } from '@/modules/runs/types/types';
import { resources } from '@/resources';

const { groups } = resources.runs;

/** Intake, one Orchestrator turn or the answer, under its title. */
export const RunStepGroup = <T extends RunStep>({ group, ...listProps }: RunStepGroupProps<T>) => {
  const { kind, turn, parallel, rows } = group;
  const title = kind === 'turn' ? groups.turn(turn) : groups[kind];

  return (
    <section aria-label={title}>
      <h3 className="pt-3.5 pb-1 text-xs text-muted-foreground">
        {title}
        {parallel > 0 && <span className="sr-only">{groups.parallel(parallel)}</span>}
      </h3>
      <RunStepList rows={rows} {...listProps} />
    </section>
  );
};
