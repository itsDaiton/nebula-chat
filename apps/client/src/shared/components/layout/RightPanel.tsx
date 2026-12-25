import { resources } from '@/resources';
import type { RightPanelProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

/** The right panel on desktop: beside the sheet, wider for a Run, or floating over it in a narrow window. */
export const RightPanel = ({ floats, children }: RightPanelProps) => (
  <aside
    aria-label={resources.shell.inspector}
    className={cn(
      'flex min-h-0 flex-col overflow-hidden pl-2.5',
      floats
        ? 'surface-popup absolute inset-y-[18px] right-[18px] z-10 w-[340px] rounded-xl border border-border-strong pr-1.5'
        : 'w-[300px] shrink-0 has-data-[view=run]:w-[420px] has-data-[view=audited-run]:w-[340px]',
    )}
  >
    {children}
  </aside>
);
