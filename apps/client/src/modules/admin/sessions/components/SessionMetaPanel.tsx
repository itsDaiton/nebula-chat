import { Link, useParams } from '@tanstack/react-router';
import { ChevronRightIcon, XIcon } from 'lucide-react';
import { useAdminUser } from '@/modules/admin/shared/hooks/useAdminUser';
import { SessionFacts } from '@/modules/admin/sessions/components/SessionFacts';
import { useSessionRead } from '@/modules/admin/sessions/hooks/useSessionRead';
import type { SessionMetaPanelProps } from '@/modules/admin/sessions/types/types';
import { resources } from '@/resources';
import { Avatar, AvatarFallback } from '@/shared/components/ui/avatar';
import { IconButton } from '@/shared/components/ui/icon-button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { initialsOf } from '@/shared/utils/initialsOf';

const text = resources.admin.sessions.panel;

/** The open Session's right panel: its owner, and its metadata from the same read the transcript made. */
export const SessionMetaPanel = ({ onClose }: SessionMetaPanelProps) => {
  // Not strict: the panel can outlive its route for a render while the dashboard navigates away.
  const { sessionId = '' } = useParams({ strict: false });
  const { data: session, isError: sessionFailed } = useSessionRead(sessionId);
  const { data: owner, isError: userFailed } = useAdminUser(session?.userId);
  // Without the Session there is no owner id to fetch, so its failure is the owner's too.
  const isError = userFailed || sessionFailed;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[11.5px] font-medium text-muted-foreground">{text.owner}</h2>
        <IconButton
          variant="ghost"
          size="icon"
          label={resources.admin.detail.close}
          onClick={onClose}
        >
          <XIcon />
        </IconButton>
      </div>
      {owner && (
        <Link
          to="/admin/users"
          search={{ selected: owner.id }}
          aria-label={text.openOwner(owner.name)}
          className="flex items-center gap-3 rounded-xl border border-border p-3 hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Avatar className="size-9">
            <AvatarFallback className="text-[13px]">{initialsOf(owner.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{owner.name}</span>
            <span className="block truncate font-mono text-[11px] text-faint">{owner.email}</span>
          </span>
          <ChevronRightIcon className="size-4 shrink-0 text-faint" />
        </Link>
      )}
      {!owner && !isError && (
        <output aria-label={text.ownerLoading}>
          <Skeleton className="h-16" />
        </output>
      )}
      {isError && (
        <p role="alert" className="text-[12.5px] text-destructive">
          {text.ownerFailed}
        </p>
      )}
      {session && <SessionFacts session={session} />}
    </div>
  );
};
