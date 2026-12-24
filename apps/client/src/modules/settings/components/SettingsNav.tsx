import type { SettingsNavProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** The dialog's section list; the active one carries the ref so focus lands on it when the dialog opens. */
export const SettingsNav = ({ sections, activeId, activeRef, onPick }: SettingsNavProps) => (
  <nav aria-label={resources.settings.nav} className="flex gap-1 overflow-x-auto md:flex-col">
    {sections.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        type="button"
        ref={activeId === id ? activeRef : undefined}
        aria-current={activeId === id ? 'page' : undefined}
        onClick={() => onPick(id)}
        className={cn(
          'flex shrink-0 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          activeId === id ? 'bg-muted font-medium' : 'hover:bg-hover',
        )}
      >
        <Icon className="size-4" />
        {label}
      </button>
    ))}
  </nav>
);
