import { ChevronDownIcon, ChevronRightIcon, WorkflowIcon } from 'lucide-react';
import { RunCardShell } from '@/modules/chat/components/RunCardShell';
import { RunProgressGroup } from '@/modules/chat/components/RunProgressGroup';
import { RunProgressStep } from '@/modules/chat/components/RunProgressStep';
import { useRunCardStore } from '@/modules/chat/stores/useRunCardStore';
import type { RunCardProps } from '@/modules/chat/types/types';
import { runCardView } from '@/modules/chat/utils/runCardView';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import { useRun } from '@/modules/runs/hooks/useRun';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { endStatusColor } from '@/modules/runs/utils/endStatusColor';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

const { run: text, meta } = resources.chat;

/** A Run's one card above its answer: Steps open while it streams, one selectable line once it ended. */
export const RunCard = ({ runId, live, isStreaming = false }: RunCardProps) => {
  const { data: saved } = useRun(runId);
  const { selectedRunId, selectRun } = useInspectorStore();
  const choice = useRunCardStore((state) => state.expanded[runId]);
  const setExpanded = useRunCardStore((state) => state.setExpanded);

  const { run, status, groups, hasTurns, summary } = runCardView({ live, saved, isStreaming });
  const isExpanded = choice ?? isStreaming;

  return (
    <RunCardShell className={cn(selectedRunId === runId && 'border-border-strong')}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          title={meta.openRun}
          aria-pressed={selectedRunId === runId}
          onClick={() => selectRun(runId)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left text-[12.5px] text-foreground-secondary outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <WorkflowIcon className="size-3.5 shrink-0" />
          {meta.run}
          {status && (
            <span className={cn('font-mono text-[11px]', endStatusColor(status))}>
              {resources.runs.status[status]}
            </span>
          )}
          {summary && (
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {summary}
            </span>
          )}
        </button>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? text.collapse : text.expand}
          onClick={() => setExpanded(runId, !isExpanded)}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-faint outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {isExpanded ? (
            <ChevronDownIcon className="size-3.5" />
          ) : (
            <ChevronRightIcon className="size-3.5" />
          )}
        </button>
      </div>
      {isExpanded && run && (
        <>
          {run.steps.length > 0 && (
            <div className="mt-2 border-t border-border pt-1.5">
              {hasTurns ? (
                groups.map((group) => (
                  <RunProgressGroup key={group.key} group={group} isStreaming={isStreaming} />
                ))
              ) : (
                <ul>
                  {run.steps.map((step) => (
                    <RunProgressStep key={step.id} step={step} isStreaming={isStreaming} />
                  ))}
                </ul>
              )}
            </div>
          )}
          <RunEndNotice run={run} className="mt-2" />
        </>
      )}
    </RunCardShell>
  );
};
