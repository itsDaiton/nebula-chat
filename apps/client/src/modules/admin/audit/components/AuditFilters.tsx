import { ListFilterIcon, UserIcon } from 'lucide-react';
import { ListAuditEntriesAction } from '@/libs/api/generated/model/listAuditEntriesAction';
import { ListAuditEntriesActorType } from '@/libs/api/generated/model/listAuditEntriesActorType';
import { Toolbar } from '@/modules/admin/shared/components/filters/Toolbar';
import { ChoiceFilter } from '@/modules/admin/shared/components/filters/ChoiceFilter';
import { DateFilter } from '@/modules/admin/shared/components/filters/DateFilter';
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
  <Toolbar label={resources.admin.audit.filters}>
    <ChoiceFilter
      icon={UserIcon}
      label={text.actor}
      value={search.actor}
      options={actorOptions}
      onChange={(actor) => onChange({ actor })}
    />
    <ChoiceFilter
      icon={ListFilterIcon}
      label={text.action}
      value={search.action}
      options={actionOptions}
      onChange={(action) => onChange({ action })}
    />
    <AuditTargetFilter value={search.target} onChange={(target) => onChange({ target })} />
    <DateFilter from={search.from} to={search.to} onChange={onChange} />
  </Toolbar>
);
