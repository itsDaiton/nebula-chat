import { ListFilterIcon, UserIcon } from 'lucide-react';
import { ListAuditEntriesAction } from '@/libs/api/generated/model/listAuditEntriesAction';
import { ListAuditEntriesActorType } from '@/libs/api/generated/model/listAuditEntriesActorType';
import { AdminToolbar } from '@/modules/admin/shared/components/AdminToolbar';
import { AdminChoiceFilter } from '@/modules/admin/shared/components/AdminChoiceFilter';
import { AdminDateFilter } from '@/modules/admin/shared/components/AdminDateFilter';
import { AuditTargetFilter } from '@/modules/admin/audit/components/AuditTargetFilter';
import type { AuditFiltersProps } from '@/modules/admin/audit/types/types';
import { resources } from '@/resources';

const { filter: text, actors } = resources.admin.audit;

const actorOptions = Object.values(ListAuditEntriesActorType).map((actor) => ({
  value: actor,
  label: actors[actor],
}));
const actionOptions = Object.values(ListAuditEntriesAction).map((action) => ({
  value: action,
  label: action,
}));

/** The Audit log's filter chips; each choice goes to the URL through `onChange`. */
export const AuditFilters = ({ search, onChange }: AuditFiltersProps) => (
  <AdminToolbar label={resources.admin.audit.filters}>
    <AdminChoiceFilter
      icon={UserIcon}
      label={text.actor}
      value={search.actor}
      options={actorOptions}
      onChange={(actor) => onChange({ actor })}
    />
    <AdminChoiceFilter
      icon={ListFilterIcon}
      label={text.action}
      value={search.action}
      options={actionOptions}
      onChange={(action) => onChange({ action })}
    />
    <AuditTargetFilter value={search.target} onChange={(target) => onChange({ target })} />
    <AdminDateFilter from={search.from} to={search.to} onChange={onChange} />
  </AdminToolbar>
);
