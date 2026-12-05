import type { AdminToolbarProps } from '@/modules/admin/shared/types/types';

/** The row of filters under a page title; `label` names it for assistive tech. */
export const AdminToolbar = ({ label, children }: AdminToolbarProps) => (
  <fieldset
    aria-label={label}
    className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 px-5 pt-0 pb-3"
  >
    {children}
  </fieldset>
);
