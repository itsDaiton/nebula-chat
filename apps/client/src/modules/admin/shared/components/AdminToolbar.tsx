import type { ReactNode } from 'react';

/** The row of filters above an admin table; on a phone it is one line that swipes sideways. */
export const AdminToolbar = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset
    aria-label={label}
    className="@container/toolbar m-0 no-scrollbar flex min-w-0 shrink-0 flex-wrap items-center gap-1.5 border-0 pt-1 pr-5 pb-3.5 pl-6 max-sm:flex-nowrap max-sm:gap-2 max-sm:overflow-x-auto max-sm:px-4 max-sm:pt-2 max-sm:pb-3 max-sm:*:shrink-0"
  >
    {children}
  </fieldset>
);
