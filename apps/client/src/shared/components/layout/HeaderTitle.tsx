import { useParams } from '@tanstack/react-router';
import { SessionTitle } from '@/modules/sessions/components/SessionTitle';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';

/** The open Session's title in the header, a grey bar while it loads. */
export const HeaderTitle = () => {
  const { id } = useParams({ strict: false });
  const { data: session, isLoading } = useSessionDetail(id);

  if (isLoading) return <Skeleton className="ml-2 h-3 w-[190px]" />;
  if (!session) return null;

  return (
    <>
      <span aria-hidden className="text-faint">
        /
      </span>
      <SessionTitle sessionId={session.id} title={session.title} />
    </>
  );
};
