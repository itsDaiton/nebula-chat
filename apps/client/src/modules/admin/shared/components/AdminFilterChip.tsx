import { XIcon } from 'lucide-react';
import type { AdminFilterChipProps } from '@/modules/admin/shared/types/types';
import { chipChrome } from '@/modules/admin/shared/utils/chipChrome';
import { cn } from '@/shared/utils/cn';

/** One filter in the toolbar: its trigger as `children`, and a × beside it while it holds a value. */
export const AdminFilterChip = ({
  children,
  active,
  dashed = false,
  clearLabel,
  onClear,
}: AdminFilterChipProps) => (
  <span className={cn(chipChrome(active, dashed), 'focus-within:ring-2 focus-within:ring-ring/50')}>
    {children}
    {active && onClear && (
      <button
        type="button"
        aria-label={clearLabel}
        className="mr-1 grid size-5 place-items-center rounded-md text-muted-foreground hover:bg-border hover:text-foreground focus-visible:outline-none"
        onClick={onClear}
      >
        <XIcon className="size-3.5" />
      </button>
    )}
  </span>
);
