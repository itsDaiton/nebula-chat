import { OperationsTable } from '@/modules/admin/operations/components/OperationsTable';
import type { QueuesTableProps } from '@/modules/admin/operations/types/types';
import { resources } from '@/resources';
import { formatCount } from '@/shared/utils/format/number';

const { queues: text, queueNames } = resources.admin.operations;
const counts = ['waiting', 'active', 'delayed', 'failed'] as const;
const columns = [
  { key: 'queue', label: text.columns.queue },
  ...counts.map((count) => ({ key: count, label: text.columns[count], right: true })),
];

export const QueuesTable = ({ queues }: QueuesTableProps) => (
  <section aria-labelledby="queues-title" className="flex flex-col">
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-5 pt-5 pb-2 text-sm sm:px-6">
      <h2 id="queues-title" className="font-medium">
        {text.title}
      </h2>
      <span className="text-muted-foreground">{text.note}</span>
    </div>
    <OperationsTable label={text.title} columns={columns}>
      {queues.map((queue) => (
        <tr key={queue.name}>
          <td className="text-foreground">{queueNames[queue.name]}</td>
          {counts.map((count) => (
            <td key={count} className="text-right">
              {formatCount(queue[count])}
            </td>
          ))}
        </tr>
      ))}
    </OperationsTable>
  </section>
);
