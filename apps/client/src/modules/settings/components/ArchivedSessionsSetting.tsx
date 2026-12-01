import { ArchiveRestoreIcon, EyeIcon } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { SettingsGroup } from '@/modules/settings/components/SettingsGroup';
import { SettingsRow } from '@/modules/settings/components/SettingsRow';
import { useSessionList } from '@/modules/sessions/hooks/useSessionList';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { useSessionRestore } from '@/modules/sessions/hooks/useSessionRestore';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { formatRelativeTime } from '@/shared/utils/format/relativeTime';
import { useNow } from '@/shared/hooks/useNow';

const { archived } = resources.settings;

/** The archived Sessions: Open reads one in the chat, Restore puts it back in the left panel. */
export const ArchivedSessionsSetting = () => {
  const { sessions, isLoading, error, hasMore, isLoadingMore, loadMore } = useSessionList({
    archived: true,
  });
  const { mutate: restore, isPending, variables } = useSessionRestore();
  const closeSettings = useSettingsDialogStore((state) => state.closeSettings);
  const navigate = useNavigate();
  const now = useNow();

  const open = (id: string) => {
    closeSettings();
    void navigate({ to: '/s/$id', params: { id } });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{archived.description}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {archived.error}
        </p>
      )}
      {isLoading && (
        <output aria-label={archived.loading} className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-[4.25rem] rounded-xl" />
          ))}
        </output>
      )}
      {!isLoading && !error && sessions.length === 0 && (
        <p className="text-sm text-muted-foreground">{archived.empty}</p>
      )}
      {sessions.length > 0 && (
        <SettingsGroup>
          {sessions.map((session) => (
            <SettingsRow
              key={session.id}
              label={session.title}
              description={archived.meta(
                formatRelativeTime(session.archivedAt ?? session.createdAt, now),
                session.messageCount,
              )}
            >
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  aria-label={`${archived.open} ${session.title}`}
                  onClick={() => open(session.id)}
                >
                  <EyeIcon />
                  {archived.open}
                </Button>
                <Button
                  variant="outline"
                  aria-label={`${archived.restore} ${session.title}`}
                  disabled={isPending && variables?.sessionId !== session.id}
                  loading={isPending && variables?.sessionId === session.id}
                  onClick={() =>
                    restore(
                      { sessionId: session.id },
                      { onSuccess: () => toast(archived.restored()) },
                    )
                  }
                >
                  <ArchiveRestoreIcon />
                  {isPending && variables?.sessionId === session.id
                    ? archived.restoring
                    : archived.restore}
                </Button>
              </div>
            </SettingsRow>
          ))}
        </SettingsGroup>
      )}
      {hasMore && (
        <div>
          <Button variant="outline" loading={isLoadingMore} onClick={loadMore}>
            {archived.loadMore}
          </Button>
        </div>
      )}
    </div>
  );
};
