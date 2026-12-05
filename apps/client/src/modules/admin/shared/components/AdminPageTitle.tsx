import type { AdminPageTitleProps } from '@/modules/admin/shared/types/types';

// One heading for every admin page, sized to the mockups; pages must not restyle it.
export const AdminPageTitle = ({ children, actions }: AdminPageTitleProps) => (
  <div className="flex items-center gap-3 px-5 pt-4 pb-3">
    <h1 className="text-lg font-semibold tracking-[-0.02em]">{children}</h1>
    {actions && (
      <>
        <span className="grow" />
        {actions}
      </>
    )}
  </div>
);
