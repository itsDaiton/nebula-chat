import { XIcon } from 'lucide-react';
import { useParams } from '@tanstack/react-router';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { RunSessionHeader } from '@/modules/inspector/components/RunSessionHeader';
import { RunEmptyState } from '@/modules/inspector/components/RunEmptyState';
import { RunView } from '@/modules/inspector/components/RunView';
import { SessionView } from '@/modules/inspector/components/SessionView';
import { useInspectorStore } from '@/modules/runs/stores/useInspectorStore';
import type { InspectorProps } from '@/modules/inspector/types/types';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

const { views } = resources.inspector;

// One view per Reply mode (ADR-0035): a Run Session shows its Run, a Direct one the Session.
export const Inspector = ({ onClose }: InspectorProps) => {
  const { id } = useParams({ strict: false });
  const selectedRunId = useInspectorStore((state) => state.selectedRunId);
  const { replyMode } = useRunMode();
  const { data: session, isLoading } = useSessionDetail(id);
  // A Session on screen decides by its own mode; a new chat follows the toggle.
  const isRun = (id ? session?.replyMode : replyMode) === 'run';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 items-center justify-between border-b border-border pr-2 pl-3.5">
        <h2 className="text-sm font-medium text-foreground">{isRun ? views.run : views.session}</h2>
        <IconButton
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          label={resources.inspector.close}
          onClick={onClose}
        >
          <XIcon />
        </IconButton>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {isLoading && (
          <output aria-label={resources.inspector.loading} className="flex flex-col gap-3.5 p-3.5">
            <Skeleton className="h-8 w-[70%]" />
            <Skeleton className="h-3" />
            <Skeleton className="h-3" />
            <Skeleton className="h-3 w-4/5" />
          </output>
        )}
        {isRun ? (
          <>
            {id && <RunSessionHeader />}
            {selectedRunId === null ? <RunEmptyState /> : <RunView runId={selectedRunId} />}
          </>
        ) : (
          (!id || session) && <SessionView />
        )}
      </div>
    </div>
  );
};
