import { ChevronDownIcon, ChevronRightIcon, WorkflowIcon } from 'lucide-react';
import { RunCardShell } from '@/modules/chat/components/RunCardShell';
import { RunCardSteps } from '@/modules/chat/components/RunCardSteps';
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
          className="flex min-w-0 flex-1 max-sm:min-h-11 items-center gap-2 rounded-sm text-left text-sm text-foreground-secondary"
        >
          <WorkflowIcon className="size-3.5 shrink-0" />
          {meta.run}
          {status && (
            <span className={cn('font-mono text-2xs', endStatusColor(status))}>
              {resources.runs.status[status]}
            </span>
          )}
          {summary && (
            <span className="font-mono text-2xs text-muted-foreground tabular-nums">{summary}</span>
          )}
        </button>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? text.collapse : text.expand}
          onClick={() => setExpanded(runId, !isExpanded)}
          className="flex size-6 max-sm:size-11 shrink-0 items-center justify-center rounded-sm text-faint hover:bg-border-strong"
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
          <RunCardSteps
            steps={run.steps}
            groups={groups}
            hasTurns={hasTurns}
            isStreaming={isStreaming}
          />
          <RunEndNotice run={run} className="mt-2" />
        </>
      )}
    </RunCardShell>
  );
};
