import { useVirtualRows } from '@/modules/admin/shared/hooks/useVirtualRows';
import type { AdminPhoneListProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

// The height of each row below, which the virtual window counts in.
const ROW_HEIGHT = 64;

/** An admin table's rows on a phone: one button per row, drawn by the page's `renderPhoneRow`. */
export const AdminPhoneList = <TRow extends { id: string }>({
  rows,
  renderPhoneRow,
  title,
  busy,
  selectedId,
  onSelect,
}: AdminPhoneListProps<TRow>) => {
  const { scrollRef, visibleRows, paddingTop, paddingBottom } = useVirtualRows(rows, ROW_HEIGHT);

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      <ul
        aria-label={title}
        aria-busy={busy}
        className={cn('px-4 transition-opacity', busy && 'opacity-60')}
        style={{ paddingTop, paddingBottom }}
      >
        {visibleRows.map((row) => (
          <li key={row.id} className="border-t border-border first:border-transparent">
            <button
              type="button"
              aria-current={row.id === selectedId || undefined}
              className="flex h-[63px] w-full items-center gap-3 text-left text-sm focus-visible:-outline-offset-2"
              onClick={() => onSelect(row.id)}
            >
              {renderPhoneRow(row)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
