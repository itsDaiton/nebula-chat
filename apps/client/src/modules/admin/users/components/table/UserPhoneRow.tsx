import { LastActive } from '@/modules/admin/shared/components/table/LastActive';
import { UserBadge } from '@/modules/admin/users/components/detail/UserBadge';
import { resources } from '@/resources';
import type { UserPhoneRowProps } from '@/modules/admin/users/types/types';

/** A User in the phone list: name over email, then the status and when they were last active. */
export const UserPhoneRow = ({ user }: UserPhoneRowProps) => (
  <>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-base font-medium">{user.name}</span>
      <span className="block truncate text-muted-foreground">{user.email}</span>
    </span>
    <UserBadge status={user.status} />
    <span className="w-8 shrink-0 text-right text-muted-foreground tabular-nums">
      <span className="sr-only">{resources.admin.users.columns.lastActive} </span>
      <LastActive at={user.updatedAt} />
    </span>
  </>
);
