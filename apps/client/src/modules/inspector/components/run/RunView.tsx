import { RunBrief } from '@/modules/inspector/components/run/RunBrief';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import { RunHeader } from '@/modules/inspector/components/run/RunHeader';
import { StepDetail } from '@/modules/inspector/components/run/StepDetail';
import { RunSteps } from '@/modules/runs/components/steps/RunSteps';
import { useRun } from '@/modules/runs/hooks/useRun';
import type { RunViewProps } from '@/modules/inspector/types/types';
import { isRunEnded } from '@/modules/runs/utils/isRunEnded';
import { resources } from '@/resources';
import { Skeleton } from '@/shared/components/ui/skeleton';

const { run: text } = resources.inspector;

/** How a Run produced its answer: end status, tokens against the Run budget, the Brief and every Step. */
export const RunView = ({ runId, audited }: RunViewProps) => {
  const { data: run, isPending, error } = useRun(runId, { audited });

  if (isPending) {
    return (
      <output aria-label={text.loading} className="flex flex-col gap-3.5 p-3.5">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-1.5 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-28 w-full" />
      </output>
    );
  }
  if (!run) {
    return (
      <p role="alert" className="p-6 text-center text-sm text-muted-foreground">
        {error.code === 'NotFound' ? text.notFound : text.loadFailed}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-[22px] p-3.5">
      <RunHeader run={run} />
      <RunEndNotice run={run} />
      {run.brief && <RunBrief brief={run.brief} />}
      <RunSteps
        steps={run.steps}
        isLive={!isRunEnded(run.status)}
        renderDetail={(step) => <StepDetail step={step} />}
        className="-mt-3 text-sm [--step-row:28px] max-sm:[--step-row:44px]"
      />
    </div>
  );
};
