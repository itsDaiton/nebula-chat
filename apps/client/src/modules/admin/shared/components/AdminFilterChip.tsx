import { XIcon } from 'lucide-react';
import type { AdminFilterChipProps } from '@/modules/admin/shared/types/types';
import { chipChrome } from '@/modules/admin/shared/utils/chipChrome';

/** One filter in the toolbar: its trigger as `children`, and a × beside it while it holds a value. */
export const AdminFilterChip = ({
  children,
  active,
  dashed = false,
  clearLabel,
  onClear,
}: AdminFilterChipProps) => (
  <span className={chipChrome(active, dashed)}>
    {children}
    {active && onClear && (
      <button
        type="button"
        aria-label={clearLabel}
        className="mr-1 grid size-5 place-items-center rounded-sm text-current max-sm:size-11 hover:bg-current/15"
        onClick={onClear}
      >
        <XIcon className="size-3.5" />
      </button>
    )}
  </span>
);
