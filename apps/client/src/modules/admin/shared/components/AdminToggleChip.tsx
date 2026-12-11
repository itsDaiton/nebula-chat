import type { AdminToggleChipProps } from '@/modules/admin/shared/types/types';
import { chipChrome } from '@/modules/admin/shared/utils/chipChrome';
import { cn } from '@/shared/utils/cn';

/** One toggle in an admin toolbar. */
export const AdminToggleChip = ({
  active,
  dashed = false,
  className,
  onClick,
  children,
}: AdminToggleChipProps) => (
  <button
    type="button"
    aria-pressed={active}
    className={cn(
      chipChrome(active, dashed),
      'gap-1.5 px-2.5 hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
      className,
    )}
    onClick={onClick}
  >
    {children}
  </button>
);
