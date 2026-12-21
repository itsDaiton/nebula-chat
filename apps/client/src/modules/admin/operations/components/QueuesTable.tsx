import { OperationsTable } from '@/modules/admin/operations/components/OperationsTable';
import type { QueuesTableProps } from '@/modules/admin/operations/types/types';
import { resources } from '@/resources';

const text = resources.admin.operations.queues;
const counts = ['waiting', 'active', 'delayed', 'failed'] as const;
const columns = [
  { key: 'queue', label: text.columns.queue },
  ...counts.map((count) => ({ key: count, label: text.columns[count], right: true })),
];

export const QueuesTable = ({ queues }: QueuesTableProps) => (
  <section aria-labelledby="queues-title" className="flex flex-col">
    <div className="flex flex-wrap items-end gap-x-4 gap-y-1 px-5 pt-5 pb-2 text-[12.5px]">
      <h2 id="queues-title" className="font-medium">
        {text.title}
      </h2>
      <span className="grow" />
      <span className="text-foreground-secondary">{text.note}</span>
    </div>
    <OperationsTable label={text.title} columns={columns} className="whitespace-nowrap">
      {queues.map((queue) => (
        <tr key={queue.name} className="border-b border-border font-mono">
          <td className="px-4 py-3">{queue.name}</td>
          {counts.map((count) => (
            <td key={count} className="px-4 py-3 text-right tabular-nums">
              {queue[count]}
            </td>
          ))}
        </tr>
      ))}
    </OperationsTable>
  </section>
);
