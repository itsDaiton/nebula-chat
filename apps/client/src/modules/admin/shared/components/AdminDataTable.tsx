import { useQuery } from '@tanstack/react-query';
import { FlexRender } from '@tanstack/react-table';
import { useVirtualRows } from '@/modules/admin/shared/hooks/useVirtualRows';
import { AdminTablePager } from '@/modules/admin/shared/components/AdminTablePager';
import { AdminTableStatus } from '@/modules/admin/shared/components/AdminTableStatus';
import type { AdminDataTableProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

const NO_ROWS: never[] = [];

/** A server-paged table: the rows come from the query the page hands in, virtualized, selectable, and paged by cursor. */
export const AdminDataTable = <TRow extends { id: string }, TSearch, TData>({
  columns,
  search,
  queryOptions,
  selectedId,
  onSelect,
  paging,
  icon,
  text,
}: AdminDataTableProps<TRow, TSearch, TData>) => {
  const query = useQuery(queryOptions(search));
  const { data, isPlaceholderData } = query;
  const { scrollRef, table, visibleRows, paddingTop, paddingBottom } = useVirtualRows(
    columns,
    data?.rows ?? NO_ROWS,
  );

  const hasRows = visibleRows.length > 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col overflow-auto">
        {hasRows && (
          <table
            aria-label={text.title}
            aria-busy={isPlaceholderData}
            className={cn(
              // Separate borders: under border-collapse a sticky header's borders leak and rows show through.
              'mx-3 w-[calc(100%-1.5rem)] min-w-[720px] shrink-0 border-separate border-spacing-0 text-sm transition-opacity',
              isPlaceholderData && 'opacity-60',
            )}
          >
            <thead className="sticky top-0 z-10">
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => (
                    <th
                      key={header.id}
                      scope="col"
                      className="h-[34px] bg-panel px-3 text-left font-medium whitespace-nowrap text-muted-foreground"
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
                      'cursor-pointer rounded-md text-foreground-secondary hover:bg-hover',
                      selected &&
                        'text-foreground [&+tr>td]:border-transparent [&>td]:border-transparent [&>td]:bg-raised [&>td:first-child]:rounded-l-md [&>td:last-child]:rounded-r-md',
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
                        className="h-10 border-t border-border px-3 whitespace-nowrap max-sm:h-11"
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
        )}
        <AdminTableStatus query={query} icon={icon} text={text} />
      </div>
      <AdminTablePager shown={data?.rows.length} nextCursor={data?.nextCursor} {...paging} />
    </div>
  );
};
