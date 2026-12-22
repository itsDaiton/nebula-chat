import type { OperationsTableProps } from '@/modules/admin/operations/types/types';
import { STATIC_HEAD } from '@/modules/admin/shared/utils/tableCells';
import { cn } from '@/shared/utils/cn';

/** A short, unpaged table; it scrolls on its own at phone width instead of clipping. */
export const OperationsTable = ({ label, columns, className, children }: OperationsTableProps) => (
  <div className="relative overflow-x-auto">
    <table aria-label={label} className={cn('w-full border-collapse text-[13px]', className)}>
      <thead className="text-[12.5px] whitespace-nowrap text-muted-foreground">
        <tr>
          {columns.map((column) => (
            <th
              key={column.key}
              scope="col"
              className={cn(STATIC_HEAD, column.right ? 'text-right' : 'text-left')}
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
