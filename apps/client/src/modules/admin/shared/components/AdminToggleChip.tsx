import type { AdminToggleChipProps } from '@/modules/admin/shared/types/types';
import { chipChrome } from '@/modules/admin/shared/utils/chipChrome';
import { cn } from '@/shared/utils/cn';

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
    className={cn(chipChrome(active, dashed), 'gap-1.5 px-2.5', className)}
    onClick={onClick}
  >
    {children}
  </button>
);
