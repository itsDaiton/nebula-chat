import type { AdminSegmentedProps } from '@/modules/admin/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** A row of mutually exclusive choices, in the look of the Overview's range switch. */
export const AdminSegmented = <T extends string | number>({
  label,
  value,
  options,
  onChange,
}: AdminSegmentedProps<T>) => (
  <fieldset
    aria-label={label}
    className="inline-flex shrink-0 rounded-md bg-raised p-0.5 max-sm:p-0"
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          'h-[26px] max-sm:min-h-11 max-sm:min-w-11 rounded-sm px-2.5 text-sm whitespace-nowrap text-muted-foreground max-sm:rounded-md hover:text-foreground',
          option.value === value && 'bg-panel text-foreground dark:bg-border-strong',
        )}
      >
        {option.label}
      </button>
    ))}
  </fieldset>
);
