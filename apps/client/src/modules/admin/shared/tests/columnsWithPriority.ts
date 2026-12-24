import type { AdminColumnMeta, AdminColumns } from '@/modules/admin/shared/types/types';

/** The columns a narrowing table gives up at one step, by id; jsdom has no layout to hide them in. */
export const columnsWithPriority = <TRow extends object>(
  columns: AdminColumns<TRow>,
  priority: AdminColumnMeta['priority'],
) =>
  columns
    .filter(({ meta }) => meta?.priority === priority)
    .map((column) => column.id ?? ('accessorKey' in column ? column.accessorKey : undefined));
