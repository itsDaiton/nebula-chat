import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import type { AdminSortHeaderProps, AdminSortSearch } from '@/modules/admin/shared/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** A column the API can order by: a click sorts by it, largest first, and a second click reverses it. */
export const AdminSortHeader = <TColumn extends string, TSearch extends AdminSortSearch<TColumn>>({
  route,
  defaults,
  column,
  label,
  alignRight = false,
}: AdminSortHeaderProps<TColumn, TSearch>) => {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const direction = search.dir ?? defaults.dir;
  const active = column === undefined || (search.sort ?? defaults.sort) === column;
  const Icon = direction === 'asc' ? ChevronUpIcon : ChevronDownIcon;

  return (
    <button
      type="button"
      aria-label={resources.admin.sort(label, active ? direction : undefined)}
      className={cn(
        'flex w-full items-center gap-1 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
        alignRight && 'justify-end',
        active && 'text-foreground-secondary',
      )}
      onClick={() =>
        void navigate({
          search: (previous) => ({
            ...previous,
            ...(column && { sort: column }),
            dir: active && direction === 'desc' ? 'asc' : 'desc',
            cursor: undefined,
          }),
        })
      }
    >
      {label}
      {active && <Icon className="size-3" />}
    </button>
  );
};
