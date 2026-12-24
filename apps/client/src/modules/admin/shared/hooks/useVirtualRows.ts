import { useTable } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import type { AdminColumns } from '@/modules/admin/shared/types/types';
import { adminTableFeatures } from '@/modules/admin/shared/utils/adminTableFeatures';

// The heights of `AdminDataTable`'s cells: taller on a phone, where a row is a touch target.
const rowHeight = () => (window.matchMedia('(min-width: 40rem)').matches ? 40 : 44);

/** The table model and virtual window for one page of rows: which rows to draw, and the padding that stands in for the rest. */
export const useVirtualRows = <TRow extends { id: string }>(
  columns: AdminColumns<TRow>,
  rows: TRow[],
) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const table = useTable({
    features: adminTableFeatures,
    columns,
    data: rows,
    getRowId: (row) => row.id,
  });
  const tableRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: rowHeight,
    overscan: 8,
    getItemKey: (index) => tableRows[index]?.id ?? index,
  });
  const items = virtualizer.getVirtualItems();
  const last = items.at(-1);

  return {
    scrollRef,
    table,
    visibleRows: items.flatMap(({ index }) => tableRows[index] ?? []),
    paddingTop: items[0]?.start ?? 0,
    paddingBottom: last ? virtualizer.getTotalSize() - last.end : 0,
  };
};
