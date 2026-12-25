import { UserRoundIcon } from 'lucide-react';
import { AdminSortMenu } from '@/modules/admin/shared/components/AdminSortMenu';
import { AdminToolbar } from '@/modules/admin/shared/components/AdminToolbar';
import { AdminToggleChip } from '@/modules/admin/shared/components/AdminToggleChip';
import { AdminSearchInput } from '@/modules/admin/shared/components/AdminSearchInput';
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
    <AdminToolbar label={text.filters}>
      <AdminSearchInput
        value={search.q}
        onChange={(q) => onChange({ q }, true)}
        label={text.search}
        placeholder={text.searchPlaceholder}
      />
      {chips.map(({ status, label, dashed }) => (
        <AdminToggleChip
          key={status}
          active={chosen.includes(status)}
          dashed={dashed}
          onClick={() => onChange({ status: toggleChoice(chosen, status) })}
        >
          {dashed && <UserRoundIcon className="size-3.5" />}
          {label}
        </AdminToggleChip>
      ))}
      <AdminSortMenu
        options={sortOptions}
        sort={search.sort ?? DEFAULT_USER_SORT}
        dir={search.dir ?? DEFAULT_USER_ORDER}
        onChange={onChange}
      />
    </AdminToolbar>
  );
};
