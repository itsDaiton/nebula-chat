import type { ListAllRunsStatusItem } from '@/libs/api/generated/model/listAllRunsStatusItem';
import { AdminToggleChip } from '@/modules/admin/shared/components/AdminToggleChip';
import { AdminDateFilter } from '@/modules/admin/shared/components/AdminDateFilter';
import { AdminOwnerFilter } from '@/modules/admin/shared/components/AdminOwnerFilter';
import type { RunFiltersProps } from '@/modules/admin/runs/types/types';
import { toggleChoice } from '@/modules/admin/shared/utils/toggleChoice';
import { AdminToolbar } from '@/modules/admin/shared/components/AdminToolbar';
import { resources } from '@/resources';

const statuses = Object.keys(resources.inspector.run.status) as ListAllRunsStatusItem[];

/** The Runs toolbar: one toggle per status, the owner while one is chosen, and the dates; none chosen means all. */
export const RunFilters = ({ search, onChange }: RunFiltersProps) => {
  const chosen = search.status ?? [];

  return (
    <AdminToolbar label={resources.admin.runs.filters}>
      {statuses.map((status) => (
        <AdminToggleChip
          key={status}
          active={chosen.includes(status)}
          className="font-mono"
          onClick={() => onChange({ status: toggleChoice(chosen, status) })}
        >
          {resources.inspector.run.status[status]}
        </AdminToggleChip>
      ))}
      {search.user && (
        <AdminOwnerFilter userId={search.user} onClear={() => onChange({ user: undefined })} />
      )}
      <AdminDateFilter from={search.from} to={search.to} onChange={onChange} />
    </AdminToolbar>
  );
};
