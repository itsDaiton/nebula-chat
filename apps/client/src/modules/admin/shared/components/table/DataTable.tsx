import { useQuery } from '@tanstack/react-query';
import { PhoneList } from '@/modules/admin/shared/components/table/PhoneList';
import { TableGrid } from '@/modules/admin/shared/components/table/TableGrid';
import { TablePager } from '@/modules/admin/shared/components/table/TablePager';
import { TableStatus } from '@/modules/admin/shared/components/table/TableStatus';
import type { DataTableProps } from '@/modules/admin/shared/types/types';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

/** A server-paged table: the rows come from the query the page hands in, virtualized, selectable, and paged by cursor. */
export const DataTable = <TRow extends { id: string }, TSearch, TData>({
  columns,
  renderPhoneRow,
  search,
  queryOptions,
  selectedId,
  onSelect,
  paging,
  icon,
  text,
}: DataTableProps<TRow, TSearch, TData>) => {
  const query = useQuery(queryOptions(search));
  const { data, isPlaceholderData } = query;
  const isPhone = !useMediaQuery('(min-width: 40rem)');

  const body = () => {
    if (!data?.rows.length) {
      return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <TableStatus query={query} icon={icon} text={text} />
        </div>
      );
    }
    const shared = {
      rows: data.rows,
      title: text.title,
      busy: isPlaceholderData,
      selectedId,
      onSelect,
    };
    return isPhone && renderPhoneRow ? (
      <PhoneList {...shared} renderPhoneRow={renderPhoneRow} />
    ) : (
      <TableGrid {...shared} columns={columns} />
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {body()}
      <TablePager shown={data?.rows.length} nextCursor={data?.nextCursor} {...paging} />
    </div>
  );
};
