import type { SegmentedControlProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** A short row of exclusive choices; the one chosen applies at once. */
export const SegmentedControl = <T extends string | number>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedControlProps<T>) => (
  <fieldset
    aria-label={label}
    className={cn('inline-flex shrink-0 rounded-md bg-raised p-0.5 max-sm:p-0', className)}
  >
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-pressed={option.value === value}
        onClick={() => onChange(option.value)}
        className={cn(
          'h-[26px] flex-1 rounded-sm px-2.5 text-sm whitespace-nowrap max-sm:min-h-11 max-sm:min-w-11 max-sm:rounded-md',
          option.value === value
            ? 'bg-border-strong text-foreground'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        {option.label}
      </button>
    ))}
  </fieldset>
);
