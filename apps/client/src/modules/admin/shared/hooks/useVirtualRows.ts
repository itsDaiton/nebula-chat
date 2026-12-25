import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';

/** The virtual window over one page of rows: which rows to draw, and the padding that stands in for the rest. */
export const useVirtualRows = <TRow extends { id: string }>(rows: TRow[], rowHeight: number) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
    getItemKey: (index) => rows[index]?.id ?? index,
  });
  const items = virtualizer.getVirtualItems();
  const last = items.at(-1);

  return {
    scrollRef,
    visibleRows: items.flatMap(({ index }) => rows[index] ?? []),
    paddingTop: items[0]?.start ?? 0,
    paddingBottom: last ? virtualizer.getTotalSize() - last.end : 0,
  };
};
