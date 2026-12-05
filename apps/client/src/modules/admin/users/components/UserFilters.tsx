import { UserRoundIcon } from 'lucide-react';
import { AdminFilterBar } from '@/modules/admin/shared/components/AdminFilterBar';
import { AdminToggleChip } from '@/modules/admin/shared/components/AdminToggleChip';
import { AdminSearchInput } from '@/modules/admin/shared/components/AdminSearchInput';
import type { UserFiltersProps, UserStatusChip } from '@/modules/admin/users/types/types';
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

/** The Users toolbar: a search box and one toggle per status; each choice goes to the URL through `onChange`. */
export const UserFilters = ({ search, onChange }: UserFiltersProps) => {
  const chosen = search.status ?? [];

  return (
    <AdminFilterBar label={text.filters}>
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
    </AdminFilterBar>
  );
};
