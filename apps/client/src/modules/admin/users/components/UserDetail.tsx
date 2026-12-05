import { UserActions } from '@/modules/admin/users/components/UserActions';
import { UserBanNotice } from '@/modules/admin/users/components/UserBanNotice';
import { AdminLastActive } from '@/modules/admin/shared/components/AdminLastActive';
import { UserSessionsList } from '@/modules/admin/users/components/UserSessionsList';
import { UserStatusBadge } from '@/modules/admin/users/components/UserStatusBadge';
import type { UserDetailProps } from '@/modules/admin/users/types/types';
import { formatDate } from '@/shared/utils/format/date';
import { ADMIN_BADGE } from '@/modules/admin/shared/utils/adminBadge';
import { resources } from '@/resources';
import { Badge } from '@/shared/components/ui/badge';

const { detail: text } = resources.admin.users;

/** One User in the right panel: status, 2FA, the ban in force, counts and dates, and their Sessions. */
export const UserDetail = ({ user }: UserDetailProps) => {
  const facts: [string, React.ReactNode][] = [
    [text.created, formatDate(user.createdAt)],
    [text.lastActive, <AdminLastActive key="lastActive" at={user.updatedAt} long />],
    [text.sessions, user.sessionsCount],
    [text.messagesSent, user.messagesSent],
    [text.pendingDeletion, user.pendingDeletionAt ? formatDate(user.pendingDeletionAt) : text.none],
  ];

  return (
    <>
      <div className="flex flex-wrap items-center gap-1">
        <UserStatusBadge status={user.status} />
        <Badge variant="outline" className={ADMIN_BADGE}>
          {user.twoFactorEnabled ? text.twoFactorOn : text.twoFactorOff}
        </Badge>
      </div>
      {user.ban && <UserBanNotice ban={user.ban} />}
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-[9px] text-[12.5px]">
        {facts.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="text-right font-mono text-xs text-foreground-secondary tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <UserSessionsList userId={user.id} />
      <UserActions user={user} />
    </>
  );
};
