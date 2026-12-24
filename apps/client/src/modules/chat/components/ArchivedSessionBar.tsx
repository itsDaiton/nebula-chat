import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { ArchiveIcon, ArchiveRestoreIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useSessionRestore } from '@/modules/sessions/hooks/useSessionRestore';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';

const { archived } = resources.settings;

/** Stands in for the composer on an archived Session, which the server refuses sends to. */
export const ArchivedSessionBar = ({ sessionId }: { sessionId: string }) => {
  const { mutate, isPending } = useSessionRestore();

  return (
    <TranscriptColumn data-slot="archived-session-bar" className="shrink-0 pb-3">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <ArchiveIcon className="size-4 shrink-0 text-muted-foreground" />
        <p className="flex-1 text-base">{archived.bar}</p>
        <Button
          variant="outline"
          loading={isPending}
          onClick={() => mutate({ sessionId }, { onSuccess: () => toast(archived.restored()) })}
        >
          <ArchiveRestoreIcon />
          {isPending ? archived.restoring : archived.restore}
        </Button>
      </div>
    </TranscriptColumn>
  );
};
