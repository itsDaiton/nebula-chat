import { UserRoundIcon } from 'lucide-react';
import { SortMenu } from '@/modules/admin/shared/components/table/SortMenu';
import { Toolbar } from '@/modules/admin/shared/components/filters/Toolbar';
import { ToggleChip } from '@/modules/admin/shared/components/filters/ToggleChip';
import { SearchInput } from '@/modules/admin/shared/components/filters/SearchInput';
import type { UserFiltersProps, UserStatusChip } from '@/modules/admin/users/types/types';
import {
  DEFAULT_USER_ORDER,
  DEFAULT_USER_SORT,
} from '@/modules/admin/users/utils/userQueryOptions';
import { toggleChoice } from '@/modules/admin/shared/utils/toggleChoice';
import { resources } from '@/resources';

const text = resources.admin.users;

// Guests are listed only when asked for, so their chip reads as an opt-in rather than a status.
const chips: UserStatusChip[] = [
  { status: 'registered', label: text.statuses.registered },
  { status: 'admin', label: text.statuses.admin },
  { status: 'banned', label: text.statuses.banned },
  { status: 'pendingDeletion', label: text.statuses.pendingDeletion },
  { status: 'unverified', label: text.statuses.unverified },
  { status: 'guest', label: text.showGuests, dashed: true },
];

const sortOptions = [
  { value: 'createdAt' as const, label: text.columns.created },
  { value: 'lastActiveAt' as const, label: text.columns.lastActive },
  { value: 'messagesSent' as const, label: text.columns.messages },
];

/** The Users toolbar: a search box and one toggle per status; each choice goes to the URL through `onChange`. */
export const UserFilters = ({ search, onChange }: UserFiltersProps) => {
  const chosen = search.status ?? [];

  return (
    <Toolbar label={text.filters}>
      <SearchInput
        value={search.q}
        onChange={(q) => onChange({ q }, true)}
        label={text.search}
        placeholder={text.searchPlaceholder}
      />
      {chips.map(({ status, label, dashed }) => (
        <ToggleChip
          key={status}
          active={chosen.includes(status)}
          dashed={dashed}
          onClick={() => onChange({ status: toggleChoice(chosen, status) })}
        >
          {dashed && <UserRoundIcon className="size-3.5" />}
          {label}
        </ToggleChip>
      ))}
      <SortMenu
        options={sortOptions}
        sort={search.sort ?? DEFAULT_USER_SORT}
        dir={search.dir ?? DEFAULT_USER_ORDER}
        onChange={onChange}
      />
    </Toolbar>
  );
};
