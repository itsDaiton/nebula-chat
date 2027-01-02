import type { AdminUserDetail } from '@/libs/api/generated/model/adminUserDetail';
import type { UserActionContext, UserActionRules } from '@/modules/admin/users/types/types';
import { resources } from '@/resources';

const { reasons } = resources.admin.users.actions;

const lastAdminReason = (lastAdmin: boolean) => (lastAdmin ? reasons.lastAdmin : undefined);

const roleReason = (user: AdminUserDetail, lastAdmin: boolean) => {
  if (user.role === 'admin') return lastAdminReason(lastAdmin);
  if (user.status === 'guest') return reasons.guest;
  if (user.status === 'unverified') return reasons.unverified;
  return user.ban ? reasons.banned : undefined;
};

/** Why each action is off for this User, if it is: a convenience mirror of the API's refusals, which stay the authority. */
export const userActionRules = (
  user: AdminUserDetail,
  { lastAdmin, self }: UserActionContext,
): UserActionRules => ({
  role: roleReason(user, lastAdmin),
  // Only asked while the User is not banned; a banned one shows Unban instead.
  ban: self ? reasons.self : lastAdminReason(lastAdmin),
  restore: user.pendingDeletionAt ? undefined : reasons.notPending,
});
