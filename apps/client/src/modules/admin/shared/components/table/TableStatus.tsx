import { TableSkeleton } from '@/modules/admin/shared/components/table/TableSkeleton';
import type { TableStatusProps } from '@/modules/admin/shared/types/types';
import { ErrorState } from '@/shared/components/states/ErrorState';
import { StateMessage } from '@/shared/components/states/StateMessage';

/** What an admin table shows in place of its rows: loading, a failed load with a retry, or empty. */
export const TableStatus = ({ query, icon, text }: TableStatusProps) => {
  const { data, isPending, error, refetch } = query;

  if (isPending) return <TableSkeleton />;
  if (error && !data)
    return <ErrorState title={text.loadFailed} error={error} onRetry={() => void refetch()} />;
  if (data?.rows.length !== 0) return null;
  return <StateMessage icon={icon} title={text.empty} description={text.emptyHint} />;
};
