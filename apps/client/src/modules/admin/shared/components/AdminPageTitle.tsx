import { createPortal } from 'react-dom';
import type { AdminPageTitleProps } from '@/modules/admin/shared/types/types';
import { useHeaderSlotStore } from '@/shared/stores/useHeaderSlotStore';

// One heading for every admin page: in the sheet's header on desktop, above the page where that header is absent.
export const AdminPageTitle = ({ children, actions }: AdminPageTitleProps) => {
  const slot = useHeaderSlotStore((state) => state.slot);
  const title = (
    <>
      <h1 className="truncate text-base font-medium">{children}</h1>
      {actions && (
        <>
          <span className="grow" />
          {actions}
        </>
      )}
    </>
  );

  return slot ? (
    createPortal(title, slot)
  ) : (
    <div className="flex items-center gap-3 px-6 pt-1 pb-3 max-sm:px-4 max-sm:pb-1">{title}</div>
  );
};
