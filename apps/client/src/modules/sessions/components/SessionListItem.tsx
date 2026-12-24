import { Link, useParams } from '@tanstack/react-router';
import { ArchiveIcon } from 'lucide-react';
import type { SessionListItemProps } from '@/modules/sessions/types/types';
import { resources } from '@/resources';
import { IconButton } from '@/shared/components/ui/icon-button';
import { cn } from '@/shared/utils/cn';

/** A Session in the left panel: its title, with an Archive button on hover or focus. */
export const SessionListItem = ({ session, onNavigate, onArchive }: SessionListItemProps) => {
  const { id } = useParams({ strict: false });
  const isActive = id === session.id;

  return (
    <li className="group relative">
      <Link
        to="/s/$id"
        params={{ id: session.id }}
        onClick={onNavigate}
        className={cn(
          'flex h-8 max-sm:min-h-11 items-center rounded-md px-2 group-focus-within:pr-8 group-hover:pr-8 text-sm text-foreground-secondary hover:bg-hover hover:text-foreground',
          isActive && 'bg-hover font-medium text-foreground',
        )}
      >
        <span className="min-w-0 flex-1 truncate">{session.title}</span>
      </Link>
      <IconButton
        variant="ghost"
        size="icon"
        side="right"
        label={`${resources.sessions.archive} ${session.title}`}
        hint={resources.sessions.archive}
        className="absolute inset-y-0 right-[5px] my-auto size-[22px] rounded-sm text-muted-foreground opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5"
        onClick={() => onArchive(session.id)}
      >
        <ArchiveIcon />
      </IconButton>
    </li>
  );
};
