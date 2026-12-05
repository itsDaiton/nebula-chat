import { FilterIcon, UserIcon } from 'lucide-react';
import { ListAuditEntriesAction } from '@/libs/api/generated/model/listAuditEntriesAction';
import { ListAuditEntriesActorType } from '@/libs/api/generated/model/listAuditEntriesActorType';
import { AdminChoiceFilter } from '@/modules/admin/shared/components/AdminChoiceFilter';
import { AdminDateFilter } from '@/modules/admin/shared/components/AdminDateFilter';
import { AuditTargetFilter } from '@/modules/admin/audit/components/AuditTargetFilter';
import type { AuditFiltersProps, AuditSearch } from '@/modules/admin/audit/types/types';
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
  <fieldset
    aria-label={resources.admin.audit.filters}
    className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 px-5 pt-0 pb-3"
  >
    <AdminChoiceFilter
      icon={UserIcon}
      label={text.actor}
      value={search.actor}
      options={actorOptions}
      onChange={(actor) => onChange({ actor: actor as AuditSearch['actor'] })}
    />
    <AdminChoiceFilter
      icon={FilterIcon}
      label={text.action}
      value={search.action}
      options={actionOptions}
      onChange={(action) => onChange({ action: action as AuditSearch['action'] })}
    />
    <AuditTargetFilter value={search.target} onChange={(target) => onChange({ target })} />
    <AdminDateFilter from={search.from} to={search.to} onChange={onChange} />
  </fieldset>
);
