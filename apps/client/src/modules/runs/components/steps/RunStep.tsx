import { StepRails } from '@/modules/runs/components/steps/StepRails';
import { StepRow } from '@/modules/runs/components/steps/StepRow';
import { STEP_INDENT } from '@/modules/runs/utils/steps/indent';
import type { RunStep as Step, RunStepProps } from '@/modules/runs/types/types';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/shared/components/ui/collapsible';

/** One Step, hung off the Step that started it; with a detail to show, selecting it opens that underneath. */
export const RunStep = <T extends Step>({
  step,
  depth,
  rails,
  isLive,
  renderDetail,
}: RunStepProps<T>) => {
  const style = { paddingLeft: depth * STEP_INDENT };
  const row = <StepRow step={step} isLive={isLive} />;

  if (!renderDetail) {
    return (
      <li className="relative" style={style}>
        <StepRails depth={depth} rails={rails} />
        {row}
      </li>
    );
  }
  return (
    <Collapsible render={<li />} className="relative" style={style}>
      <StepRails depth={depth} rails={rails} />
      <CollapsibleTrigger className="-mx-2 block w-[calc(100%+1rem)] rounded-md px-2 text-left hover:bg-hover">
        {row}
      </CollapsibleTrigger>
      {/* Lines up with the labels at the top level, and stays there under a nested Step. */}
      <CollapsibleContent style={{ paddingLeft: depth === 0 ? STEP_INDENT : 0 }}>
        {renderDetail(step)}
      </CollapsibleContent>
    </Collapsible>
  );
};
