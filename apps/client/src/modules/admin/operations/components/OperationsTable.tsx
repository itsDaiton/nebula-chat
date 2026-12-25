import type { OperationsTableProps } from '@/modules/admin/operations/types/types';
import { cn } from '@/shared/utils/cn';

/** A short, unpaged table; it scrolls on its own at phone width instead of clipping. */
export const OperationsTable = ({ label, columns, children }: OperationsTableProps) => (
  <div className="relative overflow-x-auto px-3">
    <table
      aria-label={label}
      className="w-full border-collapse text-sm text-foreground-secondary tabular-nums [&_td]:h-10 [&_td]:border-t [&_td]:border-border [&_td]:px-3 max-sm:[&_td]:h-11 max-sm:[&_td]:px-2"
    >
      <thead className="whitespace-nowrap text-muted-foreground">
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className={cn(
                'h-9 px-3 font-medium max-sm:px-2',
                column.right ? 'text-right' : 'text-left',
              )}
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
