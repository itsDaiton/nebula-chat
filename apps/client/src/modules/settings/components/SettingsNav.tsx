import type { SettingsNavProps } from '@/modules/settings/types/types';
import { resources } from '@/resources';
import { cn } from '@/shared/utils/cn';

/** The dialog's section list; the active one carries the ref so focus lands on it when the dialog opens. */
export const SettingsNav = ({ sections, activeId, activeRef, onPick }: SettingsNavProps) => (
  <nav
    aria-label={resources.settings.nav}
    className="-m-1 flex gap-1 overflow-x-auto p-1 md:flex-col"
  >
    {sections.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        type="button"
        ref={activeId === id ? activeRef : undefined}
        aria-current={activeId === id ? 'page' : undefined}
        onClick={() => onPick(id)}
        className={cn(
          'flex max-sm:min-h-11 shrink-0 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm',
          activeId === id ? 'bg-hover font-medium' : 'hover:bg-hover',
        )}
      >
        <Icon className="size-4" />
        {label}
      </button>
    ))}
  </nav>
);
