import { ServerIcon, TerminalIcon } from 'lucide-react';
import { resources } from '@/resources';
import type { AdminActorCellProps } from '@/modules/admin/shared/types/types';
import { Badge } from '@/shared/components/ui/badge';
import { formatShortId } from '@/shared/utils/format/id';
import { initialsOf } from '@/shared/utils/initialsOf';

const NON_ADMIN_ICON = { operator: TerminalIcon, system: ServerIcon } as const;

/** Who acted: an Admin by name (or short id once the account is gone), the Operator and the system as badges. */
export const AdminActorCell = ({ entry }: AdminActorCellProps) => {
  const { actors } = resources.admin.audit;

  if (entry.actorType !== 'admin') {
    const Icon = NON_ADMIN_ICON[entry.actorType];
    return (
      <Badge variant="secondary">
        <Icon />
        {actors[entry.actorType]}
      </Badge>
    );
  }

  const name = entry.actorName ?? actors.admin;
  return (
    <span
      className="inline-flex max-w-full items-center gap-2 align-middle"
      title={entry.actorUserId ?? undefined}
    >
      <span
        aria-hidden
        className="grid size-5 shrink-0 place-items-center rounded-full bg-raised text-2xs font-medium text-foreground-secondary"
      >
        {initialsOf(name)}
      </span>
      {entry.actorName === null && entry.actorUserId ? (
        <span className="font-mono text-xs">{formatShortId(entry.actorUserId)}</span>
      ) : (
        <span className="min-w-0 truncate">{name}</span>
      )}
    </span>
  );
};
