import type { SessionGroup, SessionGroupId } from '@/modules/sessions/types/types';
import type { Session } from '@/libs/api/generated/model/session';
import { localDayKey } from '@/shared/utils/dayKey';

const WEEK_DAYS = 7;
const GROUPS: SessionGroupId[] = ['today', 'thisWeek', 'earlier'];

/** The Sessions under Today, This week (the seven days before today) and Earlier, by the viewer's own days. */
export const groupSessions = (sessions: Session[], now: number): SessionGroup[] => {
  const today = new Date(now);
  const todayKey = localDayKey(today);
  // Calendar days, not 24-hour steps, so a clock change does not shift the edge.
  const weekKey = localDayKey(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - WEEK_DAYS),
  );

  // The list carries no later timestamp than its creation, which is also what the API pages it by.
  const groupOf = ({ createdAt }: Session): SessionGroupId => {
    const day = localDayKey(new Date(createdAt));
    if (day >= todayKey) return 'today';
    return day >= weekKey ? 'thisWeek' : 'earlier';
  };

  return GROUPS.map((id) => ({
    id,
    sessions: sessions.filter((session) => groupOf(session) === id),
  })).filter((group) => group.sessions.length > 0);
};
