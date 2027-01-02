import type { ToggleChipProps } from '@/modules/admin/shared/types/types';
import { chipChrome } from '@/modules/admin/shared/utils/filters/chipChrome';
import { cn } from '@/shared/utils/cn';

export const ToggleChip = ({
  active,
  dashed = false,
  className,
  onClick,
  children,
}: ToggleChipProps) => (
  <button
    type="button"
    aria-pressed={active}
    className={cn(chipChrome(active, dashed), 'gap-1.5 px-2.5', className)}
    onClick={onClick}
  >
    {children}
  </button>
);
