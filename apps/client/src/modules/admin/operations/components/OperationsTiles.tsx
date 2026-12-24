import { OperationsTile } from '@/modules/admin/operations/components/OperationsTile';
import type { OperationsTilesProps } from '@/modules/admin/operations/types/types';
import { queueBreakdown } from '@/modules/admin/operations/utils/queueBreakdown';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';
import { formatCount } from '@/shared/utils/format/number';

const text = resources.admin.operations;

/** Worker liveness and the waiting and failed totals across the queues. */
export const OperationsTiles = ({ operations }: OperationsTilesProps) => {
  const { worker, queues } = operations;
  const answering = worker.status === 'answering';
  const waiting = queueBreakdown(queues, 'waiting');
  const failed = queueBreakdown(queues, 'failed');

  return (
    <div className="@container px-5 pt-2 pb-2.5 sm:px-6">
      <div className="grid grid-cols-2 gap-2.5 @4xl:grid-cols-3">
        <OperationsTile
          label={text.tiles.worker}
          note={text.worker.instances(worker.instances)}
          className="col-span-2 @4xl:col-span-1"
        >
          {/* Not answering is a state (asleep or down), not an error: neutral, never red. */}
          <span
            aria-hidden
            className={cn('size-2.5 shrink-0 rounded-full', answering ? 'bg-success' : 'bg-faint')}
          />
          {answering ? text.worker.answering : text.worker.notAnswering}
        </OperationsTile>
        <OperationsTile label={text.tiles.waiting} note={waiting.note}>
          {formatCount(waiting.total)}
        </OperationsTile>
        <OperationsTile label={text.tiles.failed} note={failed.note}>
          <span className={cn(failed.total > 0 && 'text-destructive')}>
            {formatCount(failed.total)}
          </span>
        </OperationsTile>
      </div>
    </div>
  );
};
