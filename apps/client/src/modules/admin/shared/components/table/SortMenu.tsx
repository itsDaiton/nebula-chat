import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import { FilterChip } from '@/modules/admin/shared/components/filters/FilterChip';
import type { SortMenuProps } from '@/modules/admin/shared/types/types';
import { FILTER_CHIP_TRIGGER } from '@/modules/admin/shared/utils/filters/chipTrigger';
import { resources } from '@/resources';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';

const { sortMenu: text } = resources.admin;
const DIRECTIONS = ['desc', 'asc'] as const;

/** The table's order as a menu, in the toolbar only while the table is too narrow to show every sortable header. */
export const SortMenu = <TColumn extends string>({
  options,
  sort,
  dir,
  onChange,
}: SortMenuProps<TColumn>) => (
  // The table's 50rem less the toolbar's side padding. `relative` keeps the hidden text inside the swiping row.
  <div className="relative @min-[47.25rem]/toolbar:hidden">
    <FilterChip active={false}>
      <DropdownMenu>
        <DropdownMenuTrigger className={FILTER_CHIP_TRIGGER}>
          {dir === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}
          {text.trigger(options.find(({ value }) => value === sort)?.label ?? sort)}
          <span className="sr-only">, {text[dir]}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-44">
          <DropdownMenuRadioGroup
            aria-label={text.column}
            value={sort}
            onValueChange={(next: TColumn) => onChange({ sort: next, dir })}
          >
            {options.map(({ value, label }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            aria-label={text.direction}
            value={dir}
            onValueChange={(next: SortMenuProps<TColumn>['dir']) => onChange({ sort, dir: next })}
          >
            {DIRECTIONS.map((value) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {text[value]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </FilterChip>
  </div>
);
