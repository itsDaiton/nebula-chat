import { ListAllRunsStatusItem } from '@/libs/api/generated/model/listAllRunsStatusItem';
import { AdminSortMenu } from '@/modules/admin/shared/components/AdminSortMenu';
import { AdminToolbar } from '@/modules/admin/shared/components/AdminToolbar';
import { AdminToggleChip } from '@/modules/admin/shared/components/AdminToggleChip';
import { AdminDateFilter } from '@/modules/admin/shared/components/AdminDateFilter';
import { AdminOwnerFilter } from '@/modules/admin/shared/components/AdminOwnerFilter';
import type { RunFiltersProps } from '@/modules/admin/runs/types/types';
import { DEFAULT_RUN_ORDER, DEFAULT_RUN_SORT } from '@/modules/admin/runs/utils/runQueryOptions';
import { toggleChoice } from '@/modules/admin/shared/utils/toggleChoice';
import { resources } from '@/resources';

const { columns } = resources.admin.runs;
const sortOptions = [
  { value: 'startedAt' as const, label: columns.started },
  { value: 'duration' as const, label: columns.duration },
  { value: 'tokens' as const, label: columns.tokens },
  { value: 'cost' as const, label: columns.cost },
];
const statuses = Object.values(ListAllRunsStatusItem);

/** The Runs toolbar: one toggle per status, the owner while one is chosen, and the dates; none chosen means all. */
export const RunFilters = ({ search, onChange }: RunFiltersProps) => {
  const chosen = search.status ?? [];

  return (
    <AdminToolbar label={resources.admin.runs.filters}>
      {statuses.map((status) => (
        <AdminToggleChip
          key={status}
          active={chosen.includes(status)}
          onClick={() => onChange({ status: toggleChoice(chosen, status) })}
        >
          {resources.runs.status[status]}
        </AdminToggleChip>
      ))}
      {search.user && (
        <AdminOwnerFilter userId={search.user} onClear={() => onChange({ user: undefined })} />
      )}
      <AdminDateFilter from={search.from} to={search.to} onChange={onChange} />
      <AdminSortMenu
        options={sortOptions}
        sort={search.sort ?? DEFAULT_RUN_SORT}
        dir={search.dir ?? DEFAULT_RUN_ORDER}
        onChange={onChange}
      />
    </AdminToolbar>
  );
};
