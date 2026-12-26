import { FlexRender, useTable } from '@tanstack/react-table';
import { useVirtualRows } from '@/modules/admin/shared/hooks/useVirtualRows';
import type { AdminTableGridProps } from '@/modules/admin/shared/types/types';
import { adminTableFeatures } from '@/modules/admin/shared/utils/adminTableFeatures';
import { columnClass } from '@/modules/admin/shared/utils/columnClass';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { cn } from '@/shared/utils/cn';

// A narrow table tightens its cells before it cuts a value short.
const CELL_PADDING = 'px-3 @max-[50rem]/table:not-first:px-2 @max-[50rem]/table:first:pr-2';

/** The table itself: virtual rows that open on a click, Enter or Space, and columns that leave by priority. */
export const AdminTableGrid = <TRow extends { id: string }>({
  columns,
  rows,
  title,
  busy,
  selectedId,
  onSelect,
}: AdminTableGridProps<TRow>) => {
  const table = useTable({
    features: adminTableFeatures,
    columns,
    data: rows,
    getRowId: (row) => row.id,
  });
  // The heights of the cells below: taller on a phone, where a row is a touch target.
  const rowHeight = useMediaQuery('(min-width: 40rem)') ? 40 : 44;
  const { scrollRef, visibleRows, paddingTop, paddingBottom } = useVirtualRows(
    table.getRowModel().rows,
    rowHeight,
  );

  return (
    <div ref={scrollRef} className="@container/table min-h-0 flex-1 overflow-auto">
      <table
        aria-label={title}
        aria-busy={busy}
        className={cn(
          // Separate borders: under border-collapse a sticky header's borders leak and rows show through.
          'mx-3 w-[calc(100%-1.5rem)] border-separate border-spacing-0 text-sm tabular-nums transition-opacity max-sm:mx-1 max-sm:w-[calc(100%-0.5rem)]',
          busy && 'opacity-60',
        )}
      >
        <thead className="sticky top-0 z-10">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className={cn(
                    'h-[34px] bg-panel text-left font-medium whitespace-nowrap text-muted-foreground',
                    CELL_PADDING,
                    columnClass(header.column.columnDef.meta),
                  )}
                >
                  <FlexRender header={header} />
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {paddingTop > 0 && (
            <tr>
              <td colSpan={columns.length} style={{ height: paddingTop }} />
            </tr>
          )}
          {visibleRows.map((row) => {
            const selected = row.id === selectedId;
            return (
              <tr
                key={row.id}
                tabIndex={0}
                aria-current={selected || undefined}
                className={cn(
                  'cursor-pointer text-foreground-secondary focus-visible:-outline-offset-2',
                  // Hovered and selected are one shape: a rounded fill that covers the lines around it.
                  '[&:is(:hover,[aria-current])+tr>td]:border-transparent [&:is(:hover,[aria-current])>td]:border-transparent [&:is(:hover,[aria-current])>td]:bg-hover [&:is(:hover,[aria-current])>td:first-child]:rounded-l-md [&:is(:hover,[aria-current])>td:last-child]:rounded-r-md',
                  selected && 'text-foreground',
                )}
                onClick={() => onSelect(row.id)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  onSelect(row.id);
                }}
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      'h-10 border-t border-border whitespace-nowrap max-sm:h-11',
                      CELL_PADDING,
                      columnClass(cell.column.columnDef.meta),
                    )}
                  >
                    <FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            );
          })}
          {paddingBottom > 0 && (
            <tr>
              <td colSpan={columns.length} style={{ height: paddingBottom }} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
