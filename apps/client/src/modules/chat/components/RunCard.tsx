import { RunCardHeader } from '@/modules/chat/components/RunCardHeader';
import { RunCardToggle } from '@/modules/chat/components/RunCardToggle';
import { useRunCardStore } from '@/modules/chat/stores/useRunCardStore';
import type { RunCardProps } from '@/modules/chat/types/types';
import { runCardView } from '@/modules/chat/utils/runCardView';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import { RunSteps } from '@/modules/runs/components/RunSteps';
import { useRun } from '@/modules/runs/hooks/useRun';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A Run's one card above its answer: Steps open while it streams, one selectable line once it ended. */
export const RunCard = ({ runId, live, isStreaming = false, stepsDone }: RunCardProps) => {
  const { data: saved } = useRun(runId);
  const isSelected = useInspectorStore((state) => state.selectedRunId === runId);
  const choice = useRunCardStore((state) => state.expanded[runId]);
  const setExpanded = useRunCardStore((state) => state.setExpanded);

  const view = runCardView({ live, saved, isStreaming, stepsDone });
  const { run } = view;
  const isExpanded = choice ?? isStreaming;

  return (
    <section
      aria-label={resources.chat.run.progress}
      className={cn(
        'mb-[18px] rounded-xl bg-raised px-4 py-3 max-sm:px-3.5',
        isSelected && 'ring-[1.5px] ring-border-strong',
      )}
    >
      <div className="flex items-center gap-1">
        <RunCardHeader runId={runId} view={view} startedAt={saved?.startedAt} />
        <RunCardToggle isExpanded={isExpanded} onToggle={() => setExpanded(runId, !isExpanded)} />
      </div>
      {isExpanded && run && <RunSteps steps={run.steps} isLive={isStreaming} />}
      {/* A partial Run's reason sits with the answer it qualifies instead. */}
      {run && run.status !== 'partial' && (
        <RunEndNotice run={run} className="mt-3.5 border-t border-border-strong pt-3" />
      )}
    </section>
  );
};
