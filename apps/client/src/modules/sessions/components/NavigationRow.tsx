import { resources } from '@/resources';
import { ShortcutKeys } from '@/shared/components/ShortcutKeys';
import type { NavigationRowProps } from '@/modules/sessions/types/types';
import { cn } from '@/shared/utils/cn';

const ROW =
  'flex h-8 w-full max-sm:min-h-11 items-center gap-2.5 rounded-md px-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0';

/** One entry of the left panel's navigation; a row with nothing to open yet is a quiet "soon" placeholder. */
export const NavigationRow = ({ icon, label, isActive = false, target }: NavigationRowProps) =>
  target === 'soon' ? (
    <div aria-disabled="true" className={cn(ROW, 'text-faint')}>
      {icon}
      <span className="flex-1">{label}</span>
      <span className="text-xs">{resources.sidebar.soon}</span>
    </div>
  ) : (
    <button
      type="button"
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        ROW,
        'text-foreground-secondary hover:bg-hover hover:text-foreground [&_svg]:text-muted-foreground',
        isActive && 'bg-hover text-foreground',
      )}
      onClick={target.open}
    >
      {icon}
      <span className="flex-1 text-left">{label}</span>
      <span className="flex max-sm:hidden">
        <ShortcutKeys shortcut={target.shortcut} />
      </span>
    </button>
  );
