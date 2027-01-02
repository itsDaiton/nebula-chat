import { Facts } from '@/modules/admin/shared/components/page/Facts';
import { UserActions } from '@/modules/admin/users/components/actions/UserActions';
import { BanNotice } from '@/modules/admin/users/components/detail/BanNotice';
import { LastActive } from '@/modules/admin/shared/components/table/LastActive';
import { UserSessions } from '@/modules/admin/users/components/detail/UserSessions';
import { UserBadge } from '@/modules/admin/users/components/detail/UserBadge';
import type { UserDetailProps } from '@/modules/admin/users/types/types';
import { formatDate } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';

const { detail: text } = resources.admin.users;

/** One User in the right panel: status, 2FA, the ban in force, counts and dates, and their Sessions. */
export const UserDetail = ({ user }: UserDetailProps) => {
  const facts: [string, React.ReactNode][] = [
    [text.created, formatDate(user.createdAt)],
    [text.lastActive, <LastActive key="lastActive" at={user.updatedAt} long />],
    [text.sessions, user.sessionsCount],
    [text.messagesSent, user.messagesSent],
    [text.pendingDeletion, user.pendingDeletionAt ? formatDate(user.pendingDeletionAt) : text.none],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-1">
        <UserBadge status={user.status} onPanel />
        <Badge variant="secondary" className="bg-hover">
          {user.twoFactorEnabled ? text.twoFactorOn : text.twoFactorOff}
        </Badge>
      </div>
      {user.ban && <BanNotice ban={user.ban} />}
      <Facts facts={facts} />
      <UserSessions userId={user.id} />
      <UserActions user={user} />
    </>
  );
};
