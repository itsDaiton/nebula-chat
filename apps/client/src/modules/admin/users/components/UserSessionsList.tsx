import { Link } from '@tanstack/react-router';
import { ChevronRightIcon, MessageSquareIcon } from 'lucide-react';
import { useListUserSessions } from '@/libs/api/generated/admin/admin';
import type { UserSessionsListProps } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';

const SESSIONS_SHOWN = 10;
const { detail: text } = resources.admin.users;

/** A User's newest Sessions by title; listing them is not a content read, so nothing is audited. */
export const UserSessionsList = ({ userId }: UserSessionsListProps) => {
  const { data, isPending, isError } = useListUserSessions(
    userId,
    { limit: SESSIONS_SHOWN },
    { query: { meta: { inlineError: true } } },
  );

  return (
    <section aria-label={text.sessions}>
      <h3 className="mb-2 text-xs text-muted-foreground">{text.sessions}</h3>
      {isPending && (
        <output aria-label={text.sessionsLoading} className="flex flex-col gap-1">
          <SkeletonList count={3} className="h-[30px]" />
        </output>
      )}
      {isError && <p className="text-sm text-destructive">{text.sessionsFailed}</p>}
      {data?.sessions.length === 0 && (
        <p className="text-sm text-muted-foreground">{text.noSessions}</p>
      )}
      {data && data.sessions.length > 0 && (
        <ul>
          {data.sessions.map((session) => (
            <li key={session.id}>
              <Link
                to="/admin/sessions/$sessionId"
                params={{ sessionId: session.id }}
                className="flex h-[30px] max-sm:min-h-11 items-center gap-2.5 rounded-sm px-1.5 text-sm text-foreground-secondary hover:bg-hover hover:text-foreground"
              >
                <MessageSquareIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{session.title}</span>
                {session.archived && (
                  <span className="text-xs text-muted-foreground">{text.archived}</span>
                )}
                <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        to="/admin/sessions"
        search={{ user: userId }}
        className="mt-1 inline-flex max-sm:min-h-11 items-center px-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        {text.allSessions}
      </Link>
    </section>
  );
};
