import { ServerIcon, TerminalIcon, UserIcon } from 'lucide-react';
import { resources } from '@/resources';
import type { AdminActorCellProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';
import { formatShortId } from '@/shared/utils/format/id';

const pill =
  'inline-flex items-center gap-1.5 rounded-sm border border-transparent bg-raised px-1.5 py-0.5 font-mono text-2xs';

/** Who acted: an Admin by name (or short id once the account is gone), the Operator and the system as distinct outlined pills. */
export const AdminActorCell = ({ entry }: AdminActorCellProps) => {
  const { actors } = resources.admin.audit;

  if (entry.actorType === 'operator') {
    return (
      <span className={cn(pill, 'border-dashed border-border-strong text-muted-foreground')}>
        <TerminalIcon className="size-3" />
        {actors.operator}
      </span>
    );
  }

  if (entry.actorType === 'system') {
    return (
      <span className={cn(pill, 'border-border-strong text-muted-foreground')}>
        <ServerIcon className="size-3" />
        {actors.system}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid size-5 place-items-center rounded-full bg-raised text-muted-foreground">
        <UserIcon className="size-3" />
      </span>
      {entry.actorName ? (
        <span title={entry.actorUserId ?? undefined}>{entry.actorName}</span>
      ) : (
        <span className="font-mono text-xs" title={entry.actorUserId ?? undefined}>
          {entry.actorUserId ? formatShortId(entry.actorUserId) : actors.admin}
        </span>
      )}
    </span>
  );
};
