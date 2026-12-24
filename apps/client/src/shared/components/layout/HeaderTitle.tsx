import { useParams, useRouterState } from '@tanstack/react-router';
import { SessionTitle } from '@/modules/sessions/components/SessionTitle';
import { resources } from '@/resources';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** What the chat has open, in the header: a new chat, or a Session's title (a grey bar while it loads). */
export const HeaderTitle = () => {
  const { id } = useParams({ strict: false });
  const isNewChat = useRouterState({ select: (state) => state.location.pathname === '/' });
  const { data: session, isLoading } = useSessionDetail(id);

  if (isNewChat) {
    return (
      <p className="truncate text-base font-medium max-sm:text-sm">{resources.sidebar.newChat}</p>
    );
  }
  if (isLoading) return <Skeleton className="h-3 w-[190px]" />;
  if (!session) return null;

  return (
    <>
      <SessionTitle sessionId={session.id} title={session.title} />
      {session.archived && (
        <span className="-ml-1.5 shrink-0 text-sm text-muted-foreground">
          {resources.sessions.archivedMark}
        </span>
      )}
    </>
  );
};
