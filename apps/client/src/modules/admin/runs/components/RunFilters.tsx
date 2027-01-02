import { ListAllRunsStatusItem } from '@/libs/api/generated/model/listAllRunsStatusItem';
import { SortMenu } from '@/modules/admin/shared/components/table/SortMenu';
import { Toolbar } from '@/modules/admin/shared/components/filters/Toolbar';
import { ToggleChip } from '@/modules/admin/shared/components/filters/ToggleChip';
import { DateFilter } from '@/modules/admin/shared/components/filters/DateFilter';
import { OwnerFilter } from '@/modules/admin/shared/components/filters/OwnerFilter';
import type { RunFiltersProps } from '@/modules/admin/runs/types/types';
import { DEFAULT_RUN_ORDER, DEFAULT_RUN_SORT } from '@/modules/admin/runs/utils/queries';
import { toggleChoice } from '@/modules/admin/shared/utils/filters/toggleChoice';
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
    <Toolbar label={resources.admin.runs.filters}>
      {statuses.map((status) => (
        <ToggleChip
          key={status}
          active={chosen.includes(status)}
          onClick={() => onChange({ status: toggleChoice(chosen, status) })}
        >
          {resources.runs.status[status]}
        </ToggleChip>
      ))}
      {search.user && (
        <OwnerFilter userId={search.user} onClear={() => onChange({ user: undefined })} />
      )}
      <DateFilter from={search.from} to={search.to} onChange={onChange} />
      <SortMenu
        options={sortOptions}
        sort={search.sort ?? DEFAULT_RUN_SORT}
        dir={search.dir ?? DEFAULT_RUN_ORDER}
        onChange={onChange}
      />
    </Toolbar>
  );
};
