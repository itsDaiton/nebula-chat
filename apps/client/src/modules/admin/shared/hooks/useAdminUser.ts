import { useGetUser } from '@/libs/api/generated/admin/admin';

/** One User for an admin panel or chip; idle until there is an id, and a failure is the panel's to show. */
export const useAdminUser = (userId: string | undefined) =>
  useGetUser(userId ?? '', { query: { enabled: Boolean(userId), meta: { inlineError: true } } });
