import { useId } from 'react';
import { SessionListItem } from '@/modules/sessions/components/SessionListItem';
import type { SessionGroupListProps } from '@/modules/sessions/types/types';
import { resources } from '@/resources';

/** One group of the left panel's Sessions under its heading. */
export const SessionGroupList = ({ group, onNavigate, onArchive }: SessionGroupListProps) => {
  const headingId = useId();

  return (
    <>
      <h2 id={headingId} className="px-2 pt-[18px] pb-1.5 text-xs text-muted-foreground">
        {resources.sidebar.groups[group.id]}
      </h2>
      <ul aria-labelledby={headingId} className="flex flex-col">
        {group.sessions.map((session) => (
          <SessionListItem
            key={session.id}
            session={session}
            onNavigate={onNavigate}
            onArchive={onArchive}
          />
        ))}
      </ul>
    </>
  );
};
