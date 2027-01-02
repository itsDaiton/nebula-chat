import { Link, getRouteApi } from '@tanstack/react-router';
import { ArrowLeftIcon, EyeIcon, MessageSquareIcon } from 'lucide-react';
import { MessageSkeletons } from '@/modules/chat/components/thread/MessageSkeletons';
import { SavedThread } from '@/modules/chat/components/thread/SavedThread';
import { useSessionRetry } from '@/modules/chat/hooks/session/useSessionRetry';
import { PageTitle } from '@/modules/admin/shared/components/page/PageTitle';
import { useSessionRead } from '@/modules/admin/sessions/hooks/useSessionRead';
import { resources } from '@/resources';
import { ErrorState } from '@/shared/components/states/ErrorState';
import { StateMessage } from '@/shared/components/states/StateMessage';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';

const route = getRouteApi('/_app/admin/sessions_/$sessionId');
const text = resources.admin.sessions.transcript;

/** A Session's Messages as an Admin reads them: the chat's own rendering, read-only, under a notice of the Audit entry. */
export const SessionTranscriptPage = () => {
  const { sessionId } = route.useParams();
  const read = useSessionRead(sessionId);
  const { data: session, isPending } = read;
  const { error, isRetrying, retry } = useSessionRetry(sessionId, [read]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {session && <PageTitle>{session.title}</PageTitle>}
      <div className="mx-3.5 flex shrink-0 flex-wrap items-center gap-x-2.5 rounded-lg bg-raised px-3.5 py-[9px] text-sm text-foreground-secondary">
        {session && (
          <>
            <EyeIcon className="size-3.5 shrink-0" />
            <p className="min-w-0 flex-1">{text.notice}</p>
          </>
        )}
        <Link
          to="/admin/sessions"
          search={(previous) => previous}
          className="ml-auto inline-flex items-center gap-1 rounded-sm whitespace-nowrap hover:text-foreground max-sm:min-h-11"
        >
          <ArrowLeftIcon className="size-3.5" />
          {text.back}
        </Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {error && (
          <ErrorState
            title={text.loadFailed}
            error={error}
            isRetrying={isRetrying}
            onRetry={retry}
          />
        )}
        {session?.messages.length === 0 && (
          <StateMessage icon={MessageSquareIcon} title={text.empty} />
        )}
        {isPending && !isRetrying && (
          <output aria-label={text.loading}>
            <TranscriptColumn className="pt-7">
              <MessageSkeletons />
            </TranscriptColumn>
          </output>
        )}
        {session && (
          <TranscriptColumn className="pt-7 pb-2">
            <SavedThread messages={session.messages} />
          </TranscriptColumn>
        )}
      </div>
    </div>
  );
};
