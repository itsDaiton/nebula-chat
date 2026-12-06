import type { ReactNode } from 'react';

/** The row of filters above an admin table. */
export const AdminToolbar = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset
    aria-label={label}
    className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 px-5 pt-0 pb-3"
  >
    {children}
  </fieldset>
);
