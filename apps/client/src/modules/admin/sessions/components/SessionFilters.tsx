import { ArchiveIcon, CpuIcon } from 'lucide-react';
import { Toolbar } from '@/modules/admin/shared/components/filters/Toolbar';
import { ChoiceFilter } from '@/modules/admin/shared/components/filters/ChoiceFilter';
import { OwnerFilter } from '@/modules/admin/shared/components/filters/OwnerFilter';
import { SearchInput } from '@/modules/admin/shared/components/filters/SearchInput';
import type { SessionFiltersProps, SessionsSearch } from '@/modules/admin/sessions/types/types';
import { withRetiredChoices } from '@/modules/admin/shared/utils/filters/retiredChoices';
import { useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';

const text = resources.admin.sessions;

const archivedOptions: { value: NonNullable<SessionsSearch['archived']>; label: string }[] = [
  { value: 'true', label: text.filter.archivedOnly },
  { value: 'false', label: text.filter.activeOnly },
];

/** The Sessions toolbar: a title search, the owner while one is chosen, and Model and archived menus. */
export const SessionFilters = ({ search, onChange }: SessionFiltersProps) => {
  const { models } = useModelCatalog();
  const modelOptions = withRetiredChoices(
    models.map(({ id, label }) => ({ value: id, label })),
    search.model,
  );

  return (
    <Toolbar label={text.filters}>
      <SearchInput
        value={search.q}
        onChange={(q) => onChange({ q }, true)}
        label={text.search}
        placeholder={text.searchPlaceholder}
      />
      {search.user && (
        <OwnerFilter userId={search.user} onClear={() => onChange({ user: undefined })} />
      )}
      <ChoiceFilter
        icon={CpuIcon}
        label={text.filter.model}
        value={search.model}
        options={modelOptions}
        onChange={(model) => onChange({ model })}
      />
      <ChoiceFilter
        icon={ArchiveIcon}
        label={text.filter.archived}
        value={search.archived}
        options={archivedOptions}
        onChange={(archived) => onChange({ archived })}
      />
    </Toolbar>
  );
};
