import { AdminTableSkeleton } from '@/modules/admin/shared/components/AdminTableSkeleton';
import type { AdminTableStatusProps } from '@/modules/admin/shared/types/types';
import { ErrorState } from '@/shared/components/ErrorState';
import { StateMessage } from '@/shared/components/StateMessage';

/** What an admin table shows in place of its rows: loading, a failed load with a retry, or empty. */
export const AdminTableStatus = ({ query, icon, text }: AdminTableStatusProps) => {
  const { data, isPending, error, refetch } = query;

  if (isPending) return <AdminTableSkeleton />;
  if (error && !data)
    return <ErrorState title={text.loadFailed} error={error} onRetry={() => void refetch()} />;
  if (data?.rows.length !== 0) return null;
  return <StateMessage icon={icon} title={text.empty} description={text.emptyHint} />;
};
