import type { SegmentedControlProps } from '@/modules/settings/types/types';
import { cn } from '@/shared/utils/cn';

/** A short list of exclusive choices; the one chosen applies at once. Equal widths across a phone. */
export const SegmentedControl = <Value extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<Value>) => (
  <div role="radiogroup" aria-label={label} className="flex rounded-md bg-raised p-px sm:w-fit">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          'h-7 rounded-sm border px-2.5 text-sm max-sm:h-11 max-sm:flex-1',
          value === option.value
            ? 'border-border-strong bg-panel dark:bg-border-strong'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);
