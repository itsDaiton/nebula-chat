import type { AdminFiguresProps } from '@/modules/admin/shared/types/types';

/** The row of figures: six across where the sheet has room, then three, then pairs. Their text lines up with the page's. */
export const AdminFigures = ({ children }: AdminFiguresProps) => (
  <div className="@container -mx-2 sm:-mx-3.5">
    <div className="grid grid-cols-2 gap-1 @min-[480px]:grid-cols-3 @min-[760px]:grid-cols-6">
      {children}
    </div>
  </div>
);
