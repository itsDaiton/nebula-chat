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
  text,
}: AdminDataTableProps<TRow, TSearch, TData>) => {
  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery(queryOptions(search));
  const { scrollRef, table, visibleRows, paddingTop, paddingBottom } = useVirtualRows(
    columns,
    data?.rows ?? NO_ROWS,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        <table
          aria-label={text.title}
          aria-busy={isPlaceholderData}
          className={cn(
            // Separate borders: under border-collapse a sticky header's borders leak and rows show through.
            'w-full min-w-[720px] border-separate border-spacing-0 text-[12.5px] transition-opacity',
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
                    className="h-[34px] border-y border-border bg-raised px-3 text-left text-[11.5px] font-medium whitespace-nowrap text-muted-foreground first:pl-5"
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
                    'cursor-pointer text-foreground-secondary hover:bg-hover focus-visible:bg-hover focus-visible:outline-none',
                    selected && 'bg-hover text-foreground shadow-[inset_2px_0_0_var(--foreground)]',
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
                      className="h-10 border-b border-border px-3 whitespace-nowrap first:pl-5"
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
        <AdminTableStatus
          isPending={isPending}
          isError={isError}
          isEmpty={data?.rows.length === 0}
          onRetry={() => void refetch()}
          text={text}
        />
      </div>
      <AdminTablePager shown={data?.rows.length} nextCursor={data?.nextCursor} {...paging} />
    </div>
  );
};
