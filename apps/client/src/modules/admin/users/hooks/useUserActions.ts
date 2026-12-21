import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  getGetUserQueryKey,
  getListAuditEntriesQueryKey,
  getListUsersQueryKey,
  useBanUser,
  useRestoreUser,
  useSetUserRole,
  useUnbanUser,
} from '@/libs/api/generated/admin/admin';
import type { AdminUserDetail } from '@/libs/api/generated/model/adminUserDetail';
import { resources } from '@/resources';

const { actions: text } = resources.admin.users;

/** The User actions: each refreshes the table and detail, then toasts; a refusal is toasted by the query client. */
export const useUserActions = (user: AdminUserDetail) => {
  const queryClient = useQueryClient();
  const who = user.email;

  const refresh = async (message: string) => {
    await Promise.all(
      [getListUsersQueryKey(), getGetUserQueryKey(user.id), getListAuditEntriesQueryKey()].map(
        (queryKey) => queryClient.invalidateQueries({ queryKey }),
      ),
    );
    toast.success(message);
  };

  return {
    setRole: useSetUserRole({
      mutation: {
        onSuccess: (_, { data }) =>
          refresh(data.role === 'admin' ? text.granted(who) : text.revoked(who)),
      },
    }),
    ban: useBanUser({ mutation: { onSuccess: () => refresh(text.banned(who)) } }),
    unban: useUnbanUser({ mutation: { onSuccess: () => refresh(text.unbanned(who)) } }),
    restore: useRestoreUser({ mutation: { onSuccess: () => refresh(text.restored(who)) } }),
  };
};
