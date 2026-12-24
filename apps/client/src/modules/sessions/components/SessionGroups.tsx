import { SessionGroupList } from '@/modules/sessions/components/SessionGroupList';
import type { SessionGroupsProps } from '@/modules/sessions/types/types';
import { groupSessions } from '@/modules/sessions/utils/groupSessions';
import { resources } from '@/resources';
import { useNow } from '@/shared/hooks/useNow';

const { sessions: text } = resources;

/** The loaded Sessions by day, or what to do while there are none. */
export const SessionGroups = ({ sessions, onNavigate, onArchive }: SessionGroupsProps) => {
  const now = useNow();

  if (sessions.length === 0) {
    return (
      <div className="px-3 py-7 text-center text-sm text-muted-foreground">
        <p className="mb-0.5 font-medium text-foreground">{text.empty}</p>
        <p>{text.emptyHint}</p>
      </div>
    );
  }

  return groupSessions(sessions, now).map((group) => (
    <SessionGroupList key={group.id} group={group} onNavigate={onNavigate} onArchive={onArchive} />
  ));
};
