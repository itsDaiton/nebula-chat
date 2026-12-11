import { FilterIcon } from 'lucide-react';
import type { UsageModelFilterProps } from '@/modules/admin/usage/types/types';
import { toggleChoice } from '@/modules/admin/shared/utils/toggleChoice';
import { withRetiredChoices } from '@/modules/admin/shared/utils/withRetiredChoices';
import { FILTER_CHIP_TRIGGER } from '@/modules/admin/shared/utils/filterChipTrigger';
import { useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { resources } from '@/resources';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu';

const text = resources.admin.usage;

/** Narrows the page to some Models, and to the Run series in Prompts. */
export const UsageModelFilter = ({ selected, metric, onChange }: UsageModelFilterProps) => {
  const { models } = useModelCatalog();
  const choices = withRetiredChoices(
    [
      ...(metric === 'prompts' ? [{ value: 'run', label: text.run }] : []),
      ...models.map(({ id, label }) => ({ value: id, label })),
    ],
    selected,
  );

  return (
    <span className="inline-flex h-8 items-center rounded-lg border border-border-strong bg-panel text-[13px] focus-within:ring-2 focus-within:ring-ring/50">
      <DropdownMenu>
        <DropdownMenuTrigger aria-label={text.modelFilter} className={FILTER_CHIP_TRIGGER}>
          <FilterIcon />
          {selected ? text.modelsSelected(selected.length) : text.allModels}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-80 min-w-52 overflow-y-auto">
          <DropdownMenuItem disabled={!selected} onClick={() => onChange(undefined)}>
            {text.clearModels}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {choices.map((choice) => (
            <DropdownMenuCheckboxItem
              key={choice.value}
              checked={selected?.includes(choice.value) ?? false}
              closeOnClick={false}
              onCheckedChange={() => onChange(toggleChoice(selected ?? [], choice.value))}
            >
              {choice.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
};
