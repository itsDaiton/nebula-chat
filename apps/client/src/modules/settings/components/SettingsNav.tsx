import type { SettingsNavProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** The dialog's section list, a row that scrolls sideways on a phone; the active section carries the ref. */
export const SettingsNav = ({ sections, activeId, activeRef, onPick }: SettingsNavProps) => (
  <nav
    aria-label={resources.settings.nav}
    className="no-scrollbar -mx-4 -my-1 flex shrink-0 gap-2 overflow-x-auto px-4 py-1 md:m-0 md:flex-col md:gap-0.5 md:overflow-visible md:p-0"
  >
    {sections.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        type="button"
        ref={activeId === id ? activeRef : undefined}
        aria-current={activeId === id ? 'page' : undefined}
        onClick={() => onPick(id)}
        className={cn(
          'flex h-11 shrink-0 items-center gap-2.5 rounded-md px-2.5 text-left text-sm md:h-8 md:px-2',
          activeId === id
            ? 'bg-primary text-primary-foreground md:bg-hover md:text-foreground'
            : 'bg-raised text-foreground-secondary hover:bg-hover md:bg-transparent',
        )}
      >
        <Icon className="size-4 text-muted-foreground max-md:hidden" />
        {label}
      </button>
    ))}
  </nav>
);
