import { resources } from '@/resources';
import { ShortcutKeys } from '@/shared/components/ShortcutKeys';
import type { NavigationRowProps } from '@/modules/sessions/types/types';
import { cn } from '@/shared/utils/cn';

const ROW =
  'flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] [&_svg]:size-4 [&_svg]:shrink-0';

/** One entry of the left panel's navigation; a row with nothing to open yet is a quiet "soon" placeholder. */
export const NavigationRow = ({ icon, label, target }: NavigationRowProps) =>
  target === 'soon' ? (
    <div aria-disabled="true" className={cn(ROW, 'text-faint')}>
      {icon}
      <span className="flex-1">{label}</span>
      <span className="font-mono text-[10.5px]">{resources.sidebar.soon}</span>
    </div>
  ) : (
    <button
      type="button"
      className={cn(
        ROW,
        'text-foreground-secondary hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none [&_svg]:text-muted-foreground',
      )}
      onClick={target.open}
    >
      {icon}
      <span className="flex-1 text-left">{label}</span>
      <ShortcutKeys shortcut={target.shortcut} />
    </button>
  );
