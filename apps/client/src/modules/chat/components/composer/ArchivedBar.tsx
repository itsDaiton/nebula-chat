import { toast } from 'sonner';
import { ComposerBar } from '@/modules/chat/components/composer/ComposerBar';
import { useSessionRestore } from '@/modules/sessions/hooks/useSessionRestore';
import { resources } from '@/resources';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { Button } from '@/shared/components/ui/button';

const { archived } = resources.settings;

/** Stands in for the composer on an archived Session, which the server refuses sends to. */
export const ArchivedBar = ({ sessionId }: { sessionId: string }) => {
  const { mutate, isPending } = useSessionRestore();

  return (
    <TranscriptColumn data-slot="archived-session-bar" className="shrink-0 pb-4">
      <ComposerBar
        role="note"
        title={archived.notice}
        description={archived.bar}
        action={
          <Button
            loading={isPending}
            onClick={() => mutate({ sessionId }, { onSuccess: () => toast(archived.restored()) })}
          >
            {isPending ? archived.restoring : archived.restore}
          </Button>
        }
      />
    </TranscriptColumn>
  );
};
