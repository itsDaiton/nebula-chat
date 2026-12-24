import { WorkflowIcon } from 'lucide-react';
import { RunElapsed } from '@/modules/chat/components/RunElapsed';
import type { RunCardHeaderProps } from '@/modules/chat/types/types';
import { RunStatusText } from '@/modules/runs/components/RunStatusText';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import { resources } from '@/resources';

const { meta } = resources.chat;

/** The card's line: the Run's state in short; selecting it shows the Run in the Inspector. */
export const RunCardHeader = ({
  runId,
  view: { status, summary, turn },
  startedAt,
}: RunCardHeaderProps) => {
  const { selectedRunId, selectRun } = useInspectorStore();

  return (
    <button
      type="button"
      title={meta.openRun}
      aria-pressed={selectedRunId === runId}
      onClick={() => selectRun(runId)}
      className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left text-sm text-muted-foreground tabular-nums max-sm:-my-3 max-sm:min-h-11"
    >
      <WorkflowIcon className="size-4 shrink-0" />
      <span className="font-medium text-foreground">{meta.run}</span>
      {status && (
        <span>
          {status === 'waiting' ? resources.runs.waitingForYou : <RunStatusText status={status} />}
          {status === 'running' && startedAt && <RunElapsed startedAt={startedAt} />}
        </span>
      )}
      {summary && <span className="truncate">{summary}</span>}
      {turn > 0 && <span className="ml-auto">{resources.runs.groups.turn(turn)}</span>}
    </button>
  );
};
