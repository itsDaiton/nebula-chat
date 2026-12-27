import { resources } from '@/resources';
import { Collapsible, CollapsibleContent } from '@/shared/components/ui/collapsible';
import type { RightPanelProps } from '@/shared/types/types';
import { cn } from '@/shared/utils/cn';

const DOCKED =
  '[--panel-width:300px] w-(--panel-width) shrink-0 transition-[width,opacity] has-data-[view=run]:[--panel-width:420px] has-data-[view=audited-run]:[--panel-width:340px] data-starting-style:w-0 data-ending-style:w-0';
const FLOATING =
  'surface-popup absolute inset-y-[18px] right-[18px] z-10 [--panel-width:340px] rounded-xl transition-[translate,opacity] data-starting-style:translate-x-4 data-ending-style:translate-x-4';

/** The right panel on desktop: beside the sheet, wider for a Run, or floating over it in a narrow window. It slides in and out either way. */
export const RightPanel = ({ open, floats, children }: RightPanelProps) => (
  <Collapsible open={open} className="contents">
    <CollapsibleContent
      render={<aside aria-label={resources.shell.inspector} />}
      // Leaving the screen, it takes no focus and is not read.
      inert={!open}
      aria-hidden={!open}
      className={cn(
        'flex min-h-0 overflow-hidden duration-200 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0',
        floats ? FLOATING : DOCKED,
      )}
    >
      {/* As wide as the open panel, so nothing in it wraps anew while the panel slides. */}
      <div
        className={cn(
          'flex min-h-0 w-(--panel-width) shrink-0 flex-col pl-2.5',
          floats && 'pr-1.5',
        )}
      >
        {children}
      </div>
    </CollapsibleContent>
  </Collapsible>
);
