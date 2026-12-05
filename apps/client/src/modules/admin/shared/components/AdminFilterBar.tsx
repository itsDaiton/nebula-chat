import type { AdminFilterBarProps } from '@/modules/admin/shared/types/types';

/** The toolbar row above an admin table; `label` names the group for assistive tech. */
export const AdminFilterBar = ({ label, children }: AdminFilterBarProps) => (
  <fieldset
    aria-label={label}
    className="m-0 flex min-w-0 flex-wrap items-center gap-2 border-0 px-5 pt-0 pb-3"
  >
    {children}
  </fieldset>
);
