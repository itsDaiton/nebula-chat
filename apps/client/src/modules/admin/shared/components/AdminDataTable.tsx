import { useQuery } from '@tanstack/react-query';
import { AdminPhoneList } from '@/modules/admin/shared/components/AdminPhoneList';
import { AdminTableGrid } from '@/modules/admin/shared/components/AdminTableGrid';
import { AdminTablePager } from '@/modules/admin/shared/components/AdminTablePager';
import { AdminTableStatus } from '@/modules/admin/shared/components/AdminTableStatus';
import type { AdminDataTableProps } from '@/modules/admin/shared/types/types';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

/** A server-paged table: the rows come from the query the page hands in, virtualized, selectable, and paged by cursor. */
export const AdminDataTable = <TRow extends { id: string }, TSearch, TData>({
  columns,
  renderPhoneRow,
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
  const isPhone = !useMediaQuery('(min-width: 40rem)');

  const body = () => {
    if (!data?.rows.length) {
      return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <AdminTableStatus query={query} icon={icon} text={text} />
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
      <AdminPhoneList {...shared} renderPhoneRow={renderPhoneRow} />
    ) : (
      <AdminTableGrid {...shared} columns={columns} />
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {body()}
      <AdminTablePager shown={data?.rows.length} nextCursor={data?.nextCursor} {...paging} />
    </div>
  );
};
