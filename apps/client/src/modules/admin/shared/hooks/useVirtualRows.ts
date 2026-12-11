import { useTable, type RowData } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import type { AdminColumns } from '@/modules/admin/shared/types/types';
import { adminTableFeatures } from '@/modules/admin/shared/utils/adminTableFeatures';

const ROW_HEIGHT = 40;

/** The table model and virtual window for one page of rows: which rows to draw, and the padding that stands in for the rest. */
export const useVirtualRows = <TRow extends RowData>(
  columns: AdminColumns<TRow>,
  rows: TRow[],
  getRowId: (row: TRow) => string,
) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const table = useTable({ features: adminTableFeatures, columns, data: rows, getRowId });
  const tableRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    getItemKey: (index) => tableRows[index]?.id ?? index,
  });
  const items = virtualizer.getVirtualItems();
  const last = items.at(-1);

  return {
    scrollRef,
    table,
    tableRows,
    items,
    paddingTop: items[0]?.start ?? 0,
    paddingBottom: last ? virtualizer.getTotalSize() - last.end : 0,
  };
};
