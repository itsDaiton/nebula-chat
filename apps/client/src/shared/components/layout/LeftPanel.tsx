import type { LeftPanelProps } from '@/shared/types/types';
import { Collapsible, CollapsibleContent } from '@/shared/components/ui/collapsible';

/** The left panel on desktop. It slides: the outer box opens to the width its content keeps throughout. */
export const LeftPanel = ({ open, children }: LeftPanelProps) => (
  <Collapsible open={open} className="contents">
    <CollapsibleContent
      render={<aside />}
      // Leaving the screen, it takes no focus and is not read.
      inert={!open}
      aria-hidden={!open}
      className="-ml-2.5 flex min-h-0 w-60 shrink-0 justify-end overflow-hidden transition-[width,margin,opacity] duration-200 ease-out min-[1181px]:w-64 data-starting-style:ml-0 data-starting-style:w-0 data-starting-style:opacity-0 data-ending-style:ml-0 data-ending-style:w-0 data-ending-style:opacity-0"
    >
      <div className="flex min-h-0 w-60 shrink-0 flex-col px-3 pt-1.5 min-[1181px]:w-64">
        {children}
      </div>
    </CollapsibleContent>
  </Collapsible>
);
