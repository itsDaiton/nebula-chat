import { RefreshCwIcon, TriangleAlertIcon } from 'lucide-react';
import { AdminPageTitle } from '@/modules/admin/shared/components/AdminPageTitle';
import { FailedJobsTable } from '@/modules/admin/operations/components/FailedJobsTable';
import { OperationsTiles } from '@/modules/admin/operations/components/OperationsTiles';
import { QueuesTable } from '@/modules/admin/operations/components/QueuesTable';
import { useOperations } from '@/modules/admin/operations/hooks/useOperations';
import { formatClockTime } from '@/shared/utils/format/date';
import { resources } from '@/resources';
import { Button } from '@/shared/components/ui/button';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { StateMessage } from '@/shared/components/StateMessage';

const text = resources.admin.operations;

export const OperationsPage = () => {
  const { data, dataUpdatedAt, isPending, isError, isFetching, refetch } = useOperations();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <AdminPageTitle
        actions={
          <>
            {dataUpdatedAt > 0 && (
              <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                {text.updated(formatClockTime(dataUpdatedAt))}
              </span>
            )}
            <Button variant="outline" size="sm" loading={isFetching} onClick={() => void refetch()}>
              <RefreshCwIcon />
              {text.refresh}
            </Button>
          </>
        }
      >
        {text.title}
      </AdminPageTitle>
      {isPending && (
        <output aria-label={text.loading} className="grid gap-2.5 px-5 pt-2 sm:grid-cols-3 sm:px-6">
          <SkeletonList count={3} className="h-[140px] rounded-xl" />
        </output>
      )}
      {isError && <StateMessage role="alert" icon={TriangleAlertIcon} title={text.unavailable} />}
      {/* A failed Refresh hides the last readout rather than showing stale counts under the error. */}
      {data && !isError && (
        <>
          <OperationsTiles operations={data} />
          <QueuesTable queues={data.queues} />
          <FailedJobsTable jobs={data.failedJobs} />
        </>
      )}
    </div>
  );
};
