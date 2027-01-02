import { ShortcutKeys } from '@/shared/components/shortcuts/ShortcutKeys';
import type { NavigationRowProps } from '@/modules/sessions/types/types';
import { cn } from '@/shared/utils/cn';

/** One entry of the left panel's navigation. */
export const NavigationRow = ({
  icon,
  label,
  isActive = false,
  open,
  shortcut,
}: NavigationRowProps) => (
  <button
    type="button"
    aria-current={isActive ? 'page' : undefined}
    className={cn(
      'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm text-foreground-secondary hover:bg-hover hover:text-foreground max-sm:min-h-11 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground',
      isActive && 'bg-hover text-foreground',
    )}
    onClick={open}
  >
    {icon}
    <span className="flex-1 text-left">{label}</span>
    <span className="flex max-sm:hidden">
      <ShortcutKeys shortcut={shortcut} />
    </span>
  </button>
);
