import type { SegmentedControlProps } from '@/modules/settings/types/types';
import { cn } from '@/shared/utils/cn';

/** A short list of exclusive choices; the one chosen applies at once. */
export const SegmentedControl = <Value extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedControlProps<Value>) => (
  <div role="radiogroup" aria-label={label} className="flex rounded-md bg-raised p-0.5">
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={value === option.value}
        onClick={() => onChange(option.value)}
        className={cn(
          'max-sm:min-h-11 max-sm:min-w-11 rounded-sm px-3 py-1 text-sm',
          value === option.value
            ? 'bg-panel dark:bg-border-strong font-medium'
            : 'text-muted-foreground',
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);
