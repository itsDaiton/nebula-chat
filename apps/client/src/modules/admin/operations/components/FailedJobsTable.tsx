import { Link } from '@tanstack/react-router';
import { ChevronRightIcon, WorkflowIcon } from 'lucide-react';
import { OperationsTable } from '@/modules/admin/operations/components/OperationsTable';
import type { FailedJobsTableProps } from '@/modules/admin/operations/types/types';
import { resources } from '@/resources';
import { formatTimestamp } from '@/shared/utils/format/date';
import { formatCount } from '@/shared/utils/format/number';

const { failedJobs: text, queueNames } = resources.admin.operations;
const columns = (['failed', 'queue', 'attempts', 'error', 'run'] as const).map((key) => ({
  key,
  label: text.columns[key],
  right: key === 'attempts',
}));

export const FailedJobsTable = ({ jobs }: FailedJobsTableProps) => (
  <section aria-labelledby="failed-jobs-title" className="flex flex-col pb-5">
    <h2 id="failed-jobs-title" className="px-5 pt-5 pb-2 text-sm font-medium sm:px-6">
      {text.title}
    </h2>
    {jobs.length === 0 ? (
      <p className="px-5 text-sm text-muted-foreground sm:px-6">{text.empty}</p>
    ) : (
      <OperationsTable label={text.title} columns={columns}>
        {jobs.map((job) => (
          <tr key={`${job.queue}|${job.id}`}>
            <td className="whitespace-nowrap">{formatTimestamp(job.failedAt)}</td>
            <td className="whitespace-nowrap">{queueNames[job.queue]}</td>
            <td className="text-right">{formatCount(job.attemptsMade)}</td>
            {/* max-w-0 makes the cell take the leftover width and truncate; min-w keeps it readable on a phone. */}
            <td className="w-full max-w-0 min-w-48 truncate" title={job.error}>
              {job.error}
            </td>
            <td className="whitespace-nowrap">
              {job.runId === null ? (
                <span className="text-faint">{text.noRun}</span>
              ) : (
                <Link
                  to="/admin/runs"
                  search={{ selected: job.runId }}
                  aria-label={text.openRun}
                  title={job.runId}
                  className="inline-flex items-center gap-1 rounded-sm hover:text-foreground max-sm:min-h-11"
                >
                  <WorkflowIcon className="size-3.5" />
                  {text.runLabel(job.runId)}
                  <ChevronRightIcon className="size-3 text-faint" />
                </Link>
              )}
            </td>
          </tr>
        ))}
      </OperationsTable>
    )}
  </section>
);
